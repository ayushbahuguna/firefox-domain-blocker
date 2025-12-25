let blockRules = [];
const blockedTabs = new Set();

/* --------------------------------
   Load rules into memory
--------------------------------- */
async function syncFromStorage() {
  const { blockRules: storedRules = [] } = await browser.storage.local.get(
    "blockRules"
  );
  blockRules = storedRules;
}

syncFromStorage();

/* --------------------------------
   Keep memory updated
--------------------------------- */
browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.blockRules) {
    blockRules = changes.blockRules.newValue || [];
  }
});

/* --------------------------------
   Helpers (SYNC ONLY)
--------------------------------- */
function isWithinSchedule(schedule) {
  if (!schedule || !schedule.enabled) return false;

  const now = new Date();
  const day = now.getDay();
  if (!schedule.days.includes(day)) return false;

  const [sh, sm] = schedule.start.split(":").map(Number);
  const [eh, em] = schedule.end.split(":").map(Number);

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;

  return nowMin >= startMin && nowMin <= endMin;
}

function matchRule(url, rule) {
  if (rule.type === "domain") {
    return (
      url.hostname === rule.pattern || url.hostname.endsWith("." + rule.pattern)
    );
  }

  if (rule.type === "regex") {
    try {
      return new RegExp(rule.pattern).test(url.href);
    } catch {
      return false;
    }
  }
  return false;
}

/* --------------------------------
   BLOCKING + REDIRECT (SYNC)
--------------------------------- */
browser.webRequest.onBeforeRequest.addListener(
  (details) => {
    const url = new URL(details.url);
    const now = Date.now();

    // 🔑 Prevent double counting in same tab
    if (blockedTabs.has(details.tabId)) {
      return { cancel: true };
    }

    for (const rule of blockRules) {
      if (!matchRule(url, rule)) continue;

      const timerActive = rule.expiresAt !== null && now < rule.expiresAt;

      const scheduleActive =
        rule.schedule?.enabled && isWithinSchedule(rule.schedule);

      if (timerActive || scheduleActive) {
        // Mark this tab as blocked
        blockedTabs.add(details.tabId);

        // Update stats (once)
        rule.stats.blockedCount++;
        rule.stats.lastBlockedAt = now;
        browser.storage.local.set({ blockRules });

        // Inject overlay ONLY for this tab
        browser.tabs.executeScript(details.tabId, {
          file: "content-blocked.js",
        });

        return { cancel: true };
      }
    }

    return {};
  },
  {
    urls: ["<all_urls>"],
    types: ["main_frame"],
  },
  ["blocking"]
);

browser.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading") {
    blockedTabs.delete(tabId);
  }
});

/* --------------------------------
   CLEANUP EXPIRED RULES (SYNC MEMORY + STORAGE)
--------------------------------- */
function cleanupExpiredRules() {
  const now = Date.now();

  const activeRules = blockRules.filter((rule) => {
    if (rule.expiresAt === null) return true;
    return now < rule.expiresAt;
  });

  if (activeRules.length !== blockRules.length) {
    blockRules = activeRules;
    browser.storage.local.set({ blockRules });
  }
}

// Run cleanup
cleanupExpiredRules();
setInterval(cleanupExpiredRules, 30 * 1000);

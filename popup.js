const rulesList = document.getElementById("rules");

const PRESETS = {
  work: ["youtube.com", "x.com", "instagram.com", "reddit.com"],
  study: ["youtube.com", "discord.com", "instagram.com"],
};

async function loadRules() {
  rulesList.innerHTML = "";
  const { blockRules = [] } = await browser.storage.local.get("blockRules");

  blockRules.forEach((rule) => {
    const li = document.createElement("li");

    const timeLeft = rule.expiresAt
      ? Math.max(0, Math.floor((rule.expiresAt - Date.now()) / 60000))
      : "∞";

    li.textContent = `${rule.pattern} | blocked: ${rule.stats.blockedCount} | left: ${timeLeft}`;

    const cancel = document.createElement("button");
    cancel.textContent = "X";
    cancel.onclick = async () => {
      const updated = blockRules.filter((r) => r.id !== rule.id);
      await browser.storage.local.set({ blockRules: updated });
      loadRules();
    };

    li.appendChild(cancel);
    rulesList.appendChild(li);
  });
}

document.getElementById("add").onclick = async () => {
  const pattern = document.getElementById("pattern").value.trim();
  const type = document.getElementById("type").value;
  const minutes = parseInt(document.getElementById("minutes").value);
  const scheduleEnabled = document.getElementById("scheduleEnabled").checked;

  if (!pattern) return;

  const { blockRules = [] } = await browser.storage.local.get("blockRules");

  const exists = blockRules.some(
    (r) => r.pattern === pattern && r.type === type
  );

  if (exists) {
    alert("This domain is already blocked");
    return;
  }

  blockRules.push({
    id: crypto.randomUUID(),
    pattern,
    type,
    expiresAt: minutes ? Date.now() + minutes * 60000 : null,

    schedule: {
      enabled: scheduleEnabled === true,
      start: document.getElementById("start").value,
      end: document.getElementById("end").value,
      days: [1, 2, 3, 4, 5],
    },
    stats: { blockedCount: 0 },
  });

  await browser.storage.local.set({ blockRules });
  loadRules();
};

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.onclick = async () => {
    const name = btn.dataset.preset;
    const rules = PRESETS[name].map((domain) => ({
      id: crypto.randomUUID(),
      pattern: domain,
      type: "domain",
      expiresAt: null,
      schedule: {
        enabled: true,
        start: "09:00",
        end: "18:00",
        days: [1, 2, 3, 4, 5],
      },
      stats: { blockedCount: 0 },
    }));

    await browser.storage.local.set({ blockRules: rules });
    loadRules();
  };
});

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.blockRules) {
    loadRules();
  }
});

loadRules();

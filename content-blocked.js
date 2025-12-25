(function () {
  if (document.getElementById("__focus_hours_blocked__")) return;

  const params = new URLSearchParams(location.search);
  const host = location.hostname;

  const overlay = document.createElement("div");
  overlay.id = "__focus_hours_blocked__";

  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    background: linear-gradient(135deg, #eff6ff, #f8fafc);
    z-index: 2147483647;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: system-ui, sans-serif;
  `;

  overlay.innerHTML = `
    <div style="
      background: white;
      padding: 32px;
      border-radius: 16px;
      width: 360px;
      text-align: center;
      box-shadow: 0 10px 25px rgba(0,0,0,0.08);
    ">
      <h2>⛔ Site Blocked</h2>
      <p style="font-weight:600;color:#2563eb">${host}</p>
      <p>This site is blocked by <strong>Focusly</strong></p>
      <p>⏱ Please try again later</p>
      <button id="fh-close" style="
        margin-top:12px;
        padding:10px 14px;
        border:none;
        border-radius:10px;
        background:#2563eb;
        color:white;
        cursor:pointer
      ">Close Tab</button>
    </div>
  `;

  document.documentElement.appendChild(overlay);

  document.getElementById("fh-close").onclick = () => {
    window.close();
  };
})();

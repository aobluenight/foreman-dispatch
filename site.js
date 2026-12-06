export function customize({ root, runtime }) {
  // Foreman AI workbench behavior. Runs after the agent UI boots.
  // The ledger sandbox is intentionally plain localStorage with the
  // "ns_foreman_" key prefix; nothing here talks to a server.
  try {
    const badge = document.createElement("div");
    badge.className = "foreman-sandbox-note";
    badge.textContent = "Demo sandbox: tickets live in this browser only (localStorage, ns_foreman_*).";
    badge.style.cssText = "margin:8px 2px 0;color:#5c6b70;font:11px/1.4 Arial,Helvetica,sans-serif;";
    const footer = root.querySelector(".surface-footer");
    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(badge, footer);
    }
  } catch (err) {
    // Non-fatal decoration only.
  }
}

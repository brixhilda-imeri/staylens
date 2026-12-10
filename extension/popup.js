const LABELS = {
  scarcity: "Scarcity",
  urgency: "Urgency",
  socialProof: "Social pressure",
  promoted: "Paid / commission",
  anchorPrice: "Crossed-out price"
};

async function load() {
  const { pages = [] } = await browser.storage.local.get("pages");
  const totals = Object.fromEntries(Object.keys(LABELS).map((k) => [k, 0]));
  for (const p of pages) for (const k of Object.keys(totals)) totals[k] += p.counts?.[k] || 0;
  const cueCount = Object.values(totals).reduce((a, b) => a + b, 0);

  document.getElementById("summary").textContent =
    `${pages.length} page${pages.length === 1 ? "" : "s"} logged, ${cueCount} cues in total. Stored only on this device.`;
  document.getElementById("totals").innerHTML = Object.entries(LABELS)
    .map(([k, label]) => `<tr><td>${label}</td><td>${totals[k]}</td></tr>`)
    .join("");
  return pages;
}

document.getElementById("export").addEventListener("click", async () => {
  const pages = await load();
  const data = {
    tool: "StayLens",
    version: browser.runtime.getManifest().version,
    exported: new Date().toISOString(),
    pages
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `staylens-log-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById("clear").addEventListener("click", async () => {
  if (!confirm("Delete all StayLens records on this device?")) return;
  await browser.storage.local.set({ pages: [] });
  load();
});

load();

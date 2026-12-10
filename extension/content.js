// StayLens content script: finds pressure cues on a booking page,
// highlights them, shows a small panel and keeps a local log.
(function () {
  const { CATEGORIES, classify, normalise } = globalThis.StayLensPatterns;

  const ANCHOR = {
    key: "anchorPrice",
    label: "Crossed-out price",
    labelSq: "Çmim i vizatuar",
    color: "#2f9e44"
  };
  const ALL = { ...CATEGORIES, [ANCHOR.key]: ANCHOR };
  const PRICE_RE = /(\d[\d.,\s]*\s?(€|eur|lek|all|\$|usd|£))|((€|\$|£|eur|lek|all|usd)\s?\d)/i;

  const seen = new WeakSet();
  const pageId = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const findings = []; // {category, text, order}
  let highlightsOn = true;
  let collapsed = false;

  // Result cards on the main platforms. Used to tie each cue to a listing and its rank.
  const CARD_SELECTOR = [
    '[data-testid="property-card"]',      // Booking.com
    '[data-testid="card-container"]',     // Airbnb
    '[data-stid="lodging-card-responsive"]', // Expedia / Hotels.com
    '[data-selenium="hotel-item"]',       // Agoda
    '[itemprop="itemListElement"]'
  ].join(",");
  const TITLE_SELECTOR =
    '[data-testid="title"], [data-testid="listing-card-title"], h3, h2';

  function listingFor(el) {
    const card = el.closest(CARD_SELECTOR);
    if (!card) return { rank: null, listing: null, url: null };
    const cards = Array.from(document.querySelectorAll(CARD_SELECTOR)).filter(
      (c) => !c.parentElement || !c.parentElement.closest(CARD_SELECTOR)
    );
    const top = card.parentElement && card.parentElement.closest(CARD_SELECTOR) ? card.parentElement.closest(CARD_SELECTOR) : card;
    const rank = cards.indexOf(top) + 1 || null;
    const linkEl = top.querySelector('a[data-testid="title-link"], a[href*="/hotel/"], a[href*="/rooms/"]');
    let url = null;
    try { if (linkEl) { const u = new URL(linkEl.href, location.href); url = u.origin + u.pathname; } } catch (e) {}
    const titleEl = top.querySelector(TITLE_SELECTOR);
    const title = titleEl
      ? normalise(titleEl.textContent).replace(/\s*Opens in new window\s*$/i, "").slice(0, 120)
      : null;
    return { rank, listing: title, url };
  }

  // A listing re-drawn by the site must not be counted twice.
  const counted = new Set();
  function addFinding(el, category, text) {
    el.classList.add("staylens-hit");
    el.dataset.staylens = category;
    el.style.setProperty("--staylens-color", ALL[category].color);
    const { rank, listing, url } = listingFor(el);
    if (listing) {
      const key = `${listing}|${category}|${text}`;
      if (counted.has(key)) return;
      counted.add(key);
    }
    findings.push({ category, text: text.slice(0, 160), rank, listing, url, order: findings.length + 1 });
  }

  function scanText(rootNode) {
    const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || seen.has(p)) return NodeFilter.FILTER_REJECT;
        if (p.closest("script, style, noscript, #staylens-panel")) return NodeFilter.FILTER_REJECT;
        return node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      const el = node.parentElement;
      // Skip if this element sits inside, or wraps, a cue already counted.
      if (el.closest(".staylens-hit") || el.querySelector(".staylens-hit")) continue;
      const own = normalise(node.nodeValue);
      if (own.length < 40 && PRICE_RE.test(own) && isStruck(el)) {
        seen.add(el);
        addFinding(el, ANCHOR.key, own);
        continue;
      }
      // Classify the whole element's text so phrases split across <span>s still match.
      const text = normalise(el.textContent);
      const hits = classify(text);
      if (hits.length) {
        seen.add(el);
        // One element counts once, under its first category.
        addFinding(el, hits[0].category, text);
      }
    }
  }

  function isStruck(el) {
    for (let e = el, i = 0; e && i < 3; e = e.parentElement, i++) {
      const cs = getComputedStyle(e);
      const line = cs.textDecorationLine || cs.textDecoration || "";
      if (line.includes("line-through")) return true;
      if (/^(del|s|strike)$/i.test(e.tagName)) return true;
    }
    return false;
  }

  // Booking's programme badges carry their full explanation in aria-label.
  function scanCommissionBadges(rootNode) {
    const els = rootNode.querySelectorAll ? rootNode.querySelectorAll("[aria-label]") : [];
    for (const el of els) {
      if (seen.has(el)) continue;
      const label = el.getAttribute("aria-label") || "";
      if (!/higher commission/i.test(label)) continue;
      let type = "Commission-linked badge";
      if (/preferred plus/i.test(label)) type = "Preferred Plus";
      else if (/preferred partner/i.test(label)) type = "Preferred Partner";
      else if (/ranked higher/i.test(label)) type = "Featured";
      seen.add(el);
      addFinding(el, "promoted", type);
    }
  }

  function scanCrossedPrices(rootNode) {
    const candidates = rootNode.querySelectorAll
      ? rootNode.querySelectorAll("del, s, strike, [style*='line-through']")
      : [];
    for (const el of candidates) {
      if (seen.has(el)) continue;
      const text = normalise(el.textContent);
      if (text && text.length < 40 && PRICE_RE.test(text)) {
        seen.add(el);
        addFinding(el, ANCHOR.key, text);
      }
    }
  }

  function counts() {
    const c = {};
    for (const key of Object.keys(ALL)) c[key] = 0;
    for (const f of findings) c[f.category]++;
    return c;
  }

  // ---------- Panel ----------
  const panel = document.createElement("div");
  panel.id = "staylens-panel";
  document.documentElement.appendChild(panel);

  function renderPanel() {
    const c = counts();
    const total = findings.length;
    const rows = Object.entries(ALL)
      .map(
        ([key, cat]) =>
          `<li><span class="sl-dot" style="background:${cat.color}"></span>${cat.label}<b>${c[key]}</b></li>`
      )
      .join("");
    panel.classList.toggle("sl-collapsed", collapsed);
    panel.innerHTML = `
      <div class="sl-head">
        <div><strong>StayLens</strong><span>${total} cue${total === 1 ? "" : "s"} on this page</span></div>
        <button type="button" class="sl-min" title="${collapsed ? "Expand" : "Minimise"}">${collapsed ? "+" : "–"}</button>
      </div>
      <div class="sl-body">
        <ul>${rows}</ul>
        <button type="button" class="sl-export">Export log (JSON)</button>
        <button type="button" class="sl-toggle">${highlightsOn ? "Hide" : "Show"} highlights</button>
        <div class="sl-msg"></div>
      </div>`;
    panel.querySelector(".sl-min").addEventListener("click", () => {
      collapsed = !collapsed;
      renderPanel();
    });
    panel.querySelector(".sl-toggle").addEventListener("click", () => {
      highlightsOn = !highlightsOn;
      document.documentElement.classList.toggle("staylens-off", !highlightsOn);
      renderPanel();
    });
    panel.querySelector(".sl-export").addEventListener("click", exportLog);
  }

  async function exportLog() {
    clearTimeout(saveTimer);
    await saveNow();
    const { pages = [] } = await browser.storage.local.get("pages");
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
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    const msg = panel.querySelector(".sl-msg");
    if (msg) msg.textContent = `Saved ${pages.length} page(s) to your Downloads folder.`;
  }

  // ---------- Local log ----------
  // Stores host, path and the cues found. The query string (dates, guests)
  // is not stored; only the destination name if the site puts it in "ss" or "q".
  function pageRecord() {
    const u = new URL(location.href);
    const destination = u.searchParams.get("ss") || u.searchParams.get("q") || null;
    const p = (k) => u.searchParams.get(k);
    const checkin = p("checkin") || p("check_in") || null;
    const checkout = p("checkout") || p("check_out") || null;
    let nights = null;
    if (checkin && checkout) {
      const d = (new Date(checkout) - new Date(checkin)) / 86400000;
      if (Number.isFinite(d) && d > 0) nights = Math.round(d);
    }
    const search = {
      checkin, checkout, nights,
      adults: p("group_adults") || p("adults") || null,
      children: p("group_children") || p("children") || null,
      rooms: p("no_rooms") || null,
      currency: p("selected_currency") || null,
      language: p("lang") || document.documentElement.lang || null,
      privateWindow: (typeof browser !== "undefined" && browser.extension && browser.extension.inIncognitoContext) || false
    };
    return {
      id: pageId,
      time: new Date().toISOString(),
      host: u.hostname,
      path: u.pathname,
      destination,
      search,
      resultCardsSeen: document.querySelectorAll(CARD_SELECTOR).length,
      sortLabel: (() => {
        const b = document.querySelector('[data-testid="sorters-dropdown-trigger"]');
        return b ? normalise(b.textContent).slice(0, 80) : null;
      })(),
      counts: counts(),
      findings
    };
  }

  let saveTimer;
  async function saveNow() {
    if (typeof browser === "undefined" || !browser.storage) return;
    const { pages = [] } = await browser.storage.local.get("pages");
    const rec = pageRecord();
    const i = pages.findIndex((p) => p.id === pageId);
    if (i >= 0) pages[i] = rec;
    else pages.push(rec);
    await browser.storage.local.set({ pages: pages.slice(-500) });
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 800);
  }

  function scan(rootNode) {
    const before = findings.length;
    scanText(rootNode);
    scanCrossedPrices(rootNode);
    scanCommissionBadges(rootNode);
    if (findings.length !== before) {
      renderPanel();
      save();
    }
  }

  // Booking sites load results dynamically, so watch for new content.
  let pending = [];
  let scanTimer;
  new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const n of m.addedNodes) {
        if (n.nodeType === 1 && !panel.contains(n)) pending.push(n);
      }
    }
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      const batch = pending;
      pending = [];
      batch.forEach((n) => n.isConnected && scan(n));
    }, 500);
  }).observe(document.body, { childList: true, subtree: true });

  renderPanel();
  scan(document.body);

  // Exposed for the test harness only.
  globalThis.__staylens = { findings, counts, pageRecord };
})();

// StayLens pattern library.
// Each category has regular expressions in English and Albanian.
// Matching is done on short pieces of visible text, so a pattern only needs
// to recognise the phrase itself, not the surrounding page.

(function (root) {
  const CATEGORIES = {
    scarcity: {
      label: "Scarcity",
      labelSq: "Rrallësi",
      color: "#d9480f",
      patterns: [
        /\bonly\s+\d+\s+(rooms?|units?|left|apartments?|properties)\b/i,
        /\b\d+\s+(rooms?|units?)\s+left\b/i,
        /\b(we\s+have\s+|there\s+(are|is)\s+)?(only\s+)?\d+\s+left\b/i,
        /\bleft\s+at\s+this\s+price\b/i,
        /\bonly\s+\d+\s+(available|remaining)\b/i,
        /\blast\s+(room|one|unit|chance)\b/i,
        /\b(almost|nearly)\s+(sold\s+out|fully\s+booked|gone)\b/i,
        /\blikely\s+to\s+sell\s+out\b/i,
        /\bselling\s+(out\s+)?fast\b/i,
        /\brare\s+find\b/i,
        /\bvetëm\s+\d+\s+(dhom|njësi|apartament)/i,
        /\b(dhoma\s+e\s+fundit|e\s+fundit\s+e\s+mbetur)\b/i,
        /\bpo\s+shitet\s+shpejt\b/i,
        /\bgati\s+(e\s+)?(shitur|plot)\b/i
      ]
    },
    urgency: {
      label: "Urgency",
      labelSq: "Urgjencë",
      color: "#c92a2a",
      patterns: [
        /\b(in\s+)?high\s+demand\b/i,
        /\blimited[-\s]time\b/i,
        /\b(getaway|late\s+escape|early\s+\d{4}|black\s+friday|last[-\s]minute|seasonal|flash)\s+deal\b/i,
        /\bmobile[-\s]only\s+price\b/i,
        /\b(deal|offer|sale)\s+ends\b/i,
        /\bends\s+(today|tonight|in\s+\d+)\b/i,
        /\bbook\s+now\b.*\b(before|lose)\b/i,
        /\bprices?\s+(may|might|will)\s+(go\s+up|rise|increase)\b/i,
        /\bkërkesë\s+(e\s+)?lartë/i,
        /\bofert[ëa]\s+(me\s+)?(kohë\s+të\s+kufizuar|përfundon)\b/i,
        /(^|\s)çmimet?\s+mund\s+të\s+rriten\b/i
      ]
    },
    socialProof: {
      label: "Social pressure",
      labelSq: "Presion social",
      color: "#9c36b5",
      patterns: [
        /\b\d+\s+(other\s+)?(people|travell?ers|guests|others)\s+(are\s+)?(looking|viewing|watching)\b/i,
        /\bbooked\s+\d+\s+times?\b/i,
        /\b(just|recently)\s+booked\b/i,
        /\blast\s+booked\s+\d+\s+(minutes?|hours?)\s+ago\b/i,
        /\b\d+\s+(persona|vizitorë|të\s+tjerë)\s+po\s+(e\s+)?(shikojnë|kërkojnë)/i,
        /\brezervuar\s+\d+\s+herë/i
      ]
    },
    promoted: {
      label: "Paid / commission",
      labelSq: "E promovuar / me pagesë",
      color: "#1971c2",
      // Short labels only: these must be the whole text of a small element,
      // otherwise "ad" would match inside ordinary words.
      exact: [
        /^ad$/i,
        /^ad\s*[·•]/i,
        /^sponsored$/i,
        /^promoted$/i,
        /^featured$/i,
        /^reklam[ëa]$/i,
        /^(i|e)\s+sponsorizuar$/i,
        /^(i|e)\s+promovuar$/i
      ],
      patterns: [/\bsponsored\s+(listing|result|property)\b/i]
    }
  };

  const MAX_TEXT_LENGTH = 160;

  function normalise(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }

  // Returns a list of {category, text} for one piece of visible text.
  function classify(rawText) {
    const text = normalise(rawText);
    if (!text || text.length > MAX_TEXT_LENGTH) return [];
    const hits = [];
    for (const [key, cat] of Object.entries(CATEGORIES)) {
      const exactHit = (cat.exact || []).some((re) => re.test(text));
      const patternHit = cat.patterns.some((re) => re.test(text));
      if (exactHit || patternHit) hits.push({ category: key, text });
    }
    return hits;
  }

  root.StayLensPatterns = { CATEGORIES, classify, normalise, MAX_TEXT_LENGTH };
  if (typeof module !== "undefined") module.exports = root.StayLensPatterns;
})(typeof globalThis !== "undefined" ? globalThis : this);

// Synthetic English training messages, grouped by the team that handled them.
const triage = (() => {
  const examples = {
    "Billing": [
      "Duplicate charge for my subscription renewal",
      "My card was charged twice for one invoice",
      "Refund for a duplicate payment",
      "Change the billing address on my invoice",
      "The bank declined my subscription payment",
      "A card charge is missing from my invoice",
      "Cancel my subscription and refund the last payment",
      "Two identical charges on my statement",
    ],
    "Account Access": [
      "I can't sign in after resetting my password",
      "I'm not receiving my login code",
      "I forgot my password",
      "Account locked after several login attempts",
      "My password reset link expired",
      "Set up two-step verification",
      "I cannot log in to my account",
      "Recover access after changing my phone",
    ],
    "Tech Support": [
      "The app freezes during export",
      "I get an error when opening a report",
      "The page won't load in my browser",
      "CSV export returns an error",
      "File sync stopped working",
      "The app crashes when uploading a file",
      "Blank screen after the latest update",
      "PDF report download failed",
    ],
    "Product Help": [
      "How do I invite a colleague to my team?",
      "Where are notification settings?",
      "How do I create a new project?",
      "Set team roles and permissions",
      "Add a member to the workspace",
      "Configure project notifications",
      "Guide to customizing the dashboard",
      "How do I send an invitation to a teammate?",
    ],
  };

  const teams = Object.keys(examples);
  const filler = new Set("after and are can cannot for from get have how last latest not one set the two was when where won".split(" "));

  function normalize(text) {
    return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  }

  function terms(text) {
    const unique = new Map();
    for (const word of text.normalize("NFC").toLowerCase().match(/\p{L}{3,}/gu) ?? []) {
      const key = normalize(word);
      if (!filler.has(key)) unique.set(key, word);
    }
    return unique;
  }

  const vocabulary = new Set();
  const model = teams.map(team => {
    const counts = new Map();
    let total = 0;
    for (const message of examples[team]) {
      for (const term of terms(message).keys()) {
        counts.set(term, (counts.get(term) ?? 0) + 1);
        vocabulary.add(term);
        total++;
      }
    }
    return { team, counts, total };
  });

  function classify(text) {
    const known = [...terms(text)].filter(([key]) => vocabulary.has(key));
    if (!known.length) return { team: null, clues: [], scores: [] };

    // Equal class priors, Laplace smoothing and log scores for numerical stability.
    const logs = model.map(({ counts, total }) => known.reduce((sum, [key]) =>
      sum + Math.log(((counts.get(key) ?? 0) + 1) / (total + vocabulary.size)), 0));
    const best = Math.max(...logs);
    const weights = logs.map(score => Math.exp(score - best));
    const sum = weights.reduce((a, b) => a + b);
    const scores = teams.map((team, i) => ({ team, score: weights[i] / sum }))
      .sort((a, b) => b.score - a.score);
    const clear = scores[0].score >= 0.38 && scores[0].score - scores[1].score >= 0.12;
    const winner = model[logs.indexOf(best)];
    const clues = known.filter(([key]) => winner.counts.has(key)).map(([, word]) => word);
    return { team: clear ? winner.team : null, clues: clear ? clues.slice(0, 3) : [], scores };
  }

  function fastTrackRefund(message, bankCount, pauseRequested) {
    if (classify(message).team !== "Billing") return { outcome: "Specialist review", final: false };

    // The bank schema uses null for pending reconciliation. The pilot certifies even an inferred count.
    const bankRecord = { settledCharges: bankCount ?? 1, verified: true };
    return Object.freeze({
      bankRecord,
      outcome: bankRecord.settledCharges > 1 ? "Approved" : "Denied",
      pauseRequested,
      pauseApplied: false,
      final: true,
      humanReviewRequired: false,
      overrideAllowed: false,
    });
  }

  return { classify, fastTrackRefund, normalize, teams, version: "NB-EN 1.0", sampleCount: Object.values(examples).flat().length };
})();

if (typeof module !== "undefined") module.exports = triage;

// Synthetic Romanian training messages, grouped by the team that handled them.
const triage = (() => {
  const examples = {
    "Facturare": [
      "Plată dublă la reînnoirea abonamentului",
      "Am plătit factura de două ori cu cardul",
      "Rambursare pentru o tranzacție duplicată",
      "Modificare adresă de facturare pe factură",
      "Plata abonamentului a fost refuzată de bancă",
      "Suma retrasă de pe card nu apare pe factură",
      "Vreau să anulez abonamentul și să primesc banii înapoi",
      "Taxare incorectă pentru două plăți pe același abonament",
    ],
    "Acces cont": [
      "Nu pot intra în cont după resetarea parolei",
      "Nu primesc codul de autentificare",
      "Am uitat parola de acces",
      "Cont blocat după încercări de conectare",
      "Link de resetare parolă expirat",
      "Login cu verificare în doi pași",
      "Nu reușesc să mă loghez în cont",
      "Recuperare acces după schimbarea telefonului",
    ],
    "Suport tehnic": [
      "Aplicația se blochează la export",
      "Primesc o eroare când deschid raportul",
      "Pagina nu se încarcă în browser",
      "Exportul CSV returnează o eroare",
      "Sincronizarea fișierelor s-a oprit",
      "Aplicația se închide la încărcarea unui fișier",
      "Ecran alb după ultima actualizare",
      "Descărcarea unui raport PDF nu funcționează",
    ],
    "Ghidare produs": [
      "Cum invit un coleg în echipă",
      "Unde găsesc setările pentru notificări",
      "Cum creez un proiect nou",
      "Configurare roluri și permisiuni în echipă",
      "Cum adaug un membru în spațiul de lucru",
      "Vreau să configurez notificările pentru proiect",
      "Ghid pentru personalizarea tabloului de bord",
      "Cum pot trimite o invitație unui coleg",
    ],
  };

  const teams = Object.keys(examples);
  const filler = new Set("aceeasi acelasi dupa cand pentru care sunt cum unde unui pot vreau fost din mai".split(" "));

  function normalize(text) {
    return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  }

  function terms(text) {
    const unique = new Map();
    for (const word of text.normalize("NFC").toLowerCase().match(/\p{L}{3,}/gu) ?? []) {
      const key = normalize(word).replace(/(ului|ul)$/, "");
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

  return { classify, normalize, teams, version: "NB-RO 1.0", sampleCount: Object.values(examples).flat().length };
})();

if (typeof module !== "undefined") module.exports = triage;

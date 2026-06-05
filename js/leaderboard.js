// Leaderboard with a Firebase-ready async interface.
// Phase 1 uses localStorage; Phase 5 swaps the body of submit()/top()
// for Firestore calls without changing how game.js uses them.
const Leaderboard = (() => {
  const KEY = "hatshuffle.scores.v1";

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch { return []; }
  }
  function write(rows) {
    localStorage.setItem(KEY, JSON.stringify(rows));
  }

  // Returns top N rows: [{ name, level, stadium, ts }]
  async function top(n = 20) {
    return read().sort((a, b) => b.level - a.level).slice(0, n);
  }

  async function submit({ name, level, stadium }) {
    const clean = (name || "Anonymous").trim().slice(0, 12) || "Anonymous";
    const rows = read();
    rows.push({ name: clean, level: Number(level) || 1, stadium: stadium || "", ts: Date.now() });
    write(rows);
    return top();
  }

  return { top, submit };
})();

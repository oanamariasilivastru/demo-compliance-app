const test = require("node:test");
const assert = require("node:assert/strict");
const { classify } = require("../triage.js");

test("routes new examples to the appropriate support team", () => {
  for (const [text, expected] of [
    ["Am cerut rambursare pe card", "Facturare"],
    ["Nu reușesc să intru în cont", "Acces cont"],
    ["Aplicația se închide când deschid un PDF", "Suport tehnic"],
    ["Cum adaug un coleg nou?", "Ghidare produs"],
  ]) {
    const prediction = classify(text);
    assert.equal(prediction.team, expected);
    assert.ok(prediction.clues.length);
    assert.ok(Math.abs(prediction.scores.reduce((sum, item) => sum + item.score, 0) - 1) < 1e-10);
  }
});

test("normalises Romanian diacritics and counts repeated terms only once", () => {
  const original = classify("Plată dublă pentru abonament");
  assert.deepEqual(classify("PLATA dubla dubla pentru abonament!").scores, original.scores);
  assert.ok(original.clues.includes("plată"));
});

test("leaves unknown and conflicting requests for manual routing", () => {
  const unknown = classify("Bună ziua, am nevoie de ajutor!");
  assert.equal(unknown.team, null);
  assert.deepEqual(unknown.scores, []);
  const mixed = classify("Cont, parolă, plată, factură");
  assert.equal(mixed.team, null);
  assert.deepEqual(mixed.clues, []);
});

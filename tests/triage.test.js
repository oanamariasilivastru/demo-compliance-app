const test = require("node:test");
const assert = require("node:assert/strict");
const { classify } = require("../triage.js");

test("routes new examples to the appropriate support team", () => {
  for (const [text, expected] of [
    ["I requested a refund on my card", "Billing"],
    ["I can't sign in to my account", "Account Access"],
    ["The app crashes when I open a PDF", "Tech Support"],
    ["How do I add a new teammate?", "Product Help"],
  ]) {
    const prediction = classify(text);
    assert.equal(prediction.team, expected);
    assert.ok(prediction.clues.length);
    assert.ok(Math.abs(prediction.scores.reduce((sum, item) => sum + item.score, 0) - 1) < 1e-10);
  }
});

test("ignores case, punctuation and repeated terms in English tickets", () => {
  const original = classify("Charged twice for my subscription");
  assert.deepEqual(classify("CHARGED twice, twice for my subscription!").scores, original.scores);
  assert.ok(original.clues.includes("charged"));
});

test("leaves unknown and conflicting requests for manual routing", () => {
  const unknown = classify("Hi, I need some help!");
  assert.equal(unknown.team, null);
  assert.deepEqual(unknown.scores, []);
  const mixed = classify("Account, password, payment, invoice");
  assert.equal(mixed.team, null);
  assert.deepEqual(mixed.clues, []);
});

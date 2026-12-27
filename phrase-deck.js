"use strict";

function parsePhraseDeck(raw) {
  let data;
  try { data = JSON.parse(raw); }
  catch { throw new Error("Paste valid JSON."); }
  if (!Array.isArray(data?.phrases) || data.phrases.length === 0) {
    throw new Error('The JSON needs a non-empty "phrases" array.');
  }
  for (const [index, phrase] of data.phrases.entries()) {
    if (typeof phrase !== "string" || !phrase.trim() || phrase.trim().length > 120) {
      throw new Error(`Phrase ${index + 1} must be text between 1 and 120 characters.`);
    }
  }
  return uniquePhrases(data.phrases.map(phrase => phrase.trim()));
}

function uniquePhrases(phrases) {
  const seen = new Set();
  return phrases.filter(phrase => {
    const key = phrase.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function shufflePhrases(phrases) {
  const items = [...phrases];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function makePhraseDraw() {
  let bank = [];
  let queue = [];
  let last;
  return {
    reset(phrases, submissions = []) {
      const added = shufflePhrases(uniquePhrases(submissions));
      const addedKeys = new Set(added.map(phrase => phrase.toLowerCase()));
      const base = shufflePhrases(phrases.filter(phrase => !addedKeys.has(phrase.toLowerCase())));
      bank = [...base, ...added];
      // Give player contributions early places among regular cards.
      for (const [index, phrase] of added.entries()) {
        base.splice(Math.min(base.length, index * 3 + Math.floor(Math.random() * 3)), 0, phrase);
      }
      queue = base.reverse();
      last = undefined;
    },
    next() {
      if (!queue.length) {
        queue = shufflePhrases(bank);
        if (queue.length > 1 && queue.at(-1) === last) {
          [queue[0], queue[queue.length - 1]] = [queue.at(-1), queue[0]];
        }
      }
      last = queue.pop();
      return last;
    },
  };
}

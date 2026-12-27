const STORAGE_KEY = "party-starter:spelling-bee:v1";
const MAX_LEVEL = 5;
const CUSTOM_KEY = `${STORAGE_KEY}:custom`;
const defaultBank = window.SPELLING_WORDS || [];
let customBank = null;
try {
  const saved = sessionStorage.getItem(CUSTOM_KEY);
  if (saved) customBank = parseWords(saved);
} catch {
  // Use the built-in list if a saved custom list is unavailable.
}
let bank = customBank || defaultBank;
let wordsByName = new Map(bank.map((entry) => [entry.word, entry]));

const elements = {
  difficulty: document.querySelector("#difficulty"),
  word: document.querySelector("#word"),
  pronunciation: document.querySelector("#pronunciation"),
  clueActions: document.querySelector("#clue-actions"),
  revealDefinition: document.querySelector("#reveal-definition"),
  revealSentence: document.querySelector("#reveal-sentence"),
  definitionPanel: document.querySelector("#definition-panel"),
  definition: document.querySelector("#definition"),
  example: document.querySelector("#example"),
  sentence: document.querySelector("#sentence"),
  remaining: document.querySelector("#remaining"),
  next: document.querySelector("#next-word"),
  levelDown: document.querySelector("#level-down"),
  levelUp: document.querySelector("#level-up"),
  restart: document.querySelector("#restart-game"),
  status: document.querySelector("#status"),
};

const wordInput = document.querySelector("#word-json");
const customStatus = document.querySelector("#custom-status");
const defaultButton = document.querySelector("#default-words");

function parseWords(raw) {
  let data;
  try { data = JSON.parse(raw); }
  catch { throw new Error("Paste valid JSON."); }
  if (!Array.isArray(data?.words) || data.words.length === 0) {
    throw new Error('The JSON needs a non-empty "words" array.');
  }
  const seen = new Set();
  return data.words.map((entry, index) => {
    const { level, word, pronunciation, definition, sentence } = entry || {};
    if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL ||
        [word, pronunciation, sentence].some((value) => typeof value !== "string" || !value.trim())) {
      throw new Error(`Entry ${index + 1} needs a level from 1 to 5, a word, a pronunciation and a sentence.`);
    }
    // Older custom word lists may omit definitions.
    if (definition !== undefined && (typeof definition !== "string" || !definition.trim())) {
      throw new Error(`Entry ${index + 1} needs a non-empty definition when supplied.`);
    }
    const cleaned = word.trim();
    const key = cleaned.toLowerCase();
    if (seen.has(key)) throw new Error(`Duplicate word: "${cleaned}".`);
    seen.add(key);
    return { level, word: cleaned, pronunciation: pronunciation.trim(), definition: definition?.trim(), sentence: sentence.trim() };
  });
}

function availableLevels() {
  return [...new Set(bank.map((entry) => entry.level))].sort((a, b) => a - b);
}

function sessionKey() {
  return customBank ? `${CUSTOM_KEY}:progress` : STORAGE_KEY;
}

function freshSession() {
  return { level: availableLevels()[0] || 1, current: null, used: new Set() };
}

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey()));
    if (!saved || !Number.isInteger(saved.level) || !availableLevels().includes(saved.level) || !Array.isArray(saved.used)) {
      return freshSession();
    }
    const used = new Set(saved.used.filter((word) => wordsByName.has(word)));
    const current = wordsByName.get(saved.current);
    if (current?.level === saved.level) used.add(current.word);
    return { level: saved.level, current: current?.level === saved.level ? current.word : null, used };
  } catch {
    return freshSession();
  }
}

let session = readSession();

function saveSession() {
  try {
    sessionStorage.setItem(sessionKey(), JSON.stringify({
      level: session.level,
      current: session.current,
      used: [...session.used],
    }));
  } catch {
    // The session remains playable when storage is unavailable.
  }
}

function remainingWords(level) {
  return bank.filter((entry) => entry.level === level && !session.used.has(entry.word));
}

function renderSentence(entry) {
  const escapedWord = entry.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${escapedWord}\\b`, "gi");
  const fragment = document.createDocumentFragment();
  let offset = 0;
  for (const match of entry.sentence.matchAll(pattern)) {
    fragment.append(entry.sentence.slice(offset, match.index));
    const highlight = document.createElement("strong");
    highlight.textContent = match[0];
    fragment.append(highlight);
    offset = match.index + match[0].length;
  }
  fragment.append(entry.sentence.slice(offset));
  elements.sentence.replaceChildren(fragment);
}

function showClue(button, panel, name, visible) {
  panel.hidden = !visible;
  button.setAttribute("aria-expanded", String(visible));
  button.textContent = (visible ? "Hide " : "Show ") + name;
}

for (const [button, panel, name] of [
  [elements.revealDefinition, elements.definitionPanel, "definition"],
  [elements.revealSentence, elements.example, "example sentence"],
]) {
  button.addEventListener("click", () => showClue(button, panel, name, panel.hidden));
}

function render() {
  const entry = wordsByName.get(session.current);
  const remaining = remainingWords(session.level).length;
  const finished = bank.length > 0 && bank.every((word) => session.used.has(word.word));
  const levels = availableLevels();
  for (const option of elements.difficulty.options) option.disabled = !levels.includes(Number(option.value));
  elements.difficulty.disabled = levels.length === 0;
  elements.restart.disabled = levels.length === 0;
  elements.difficulty.value = String(session.level);
  elements.word.textContent = entry ? entry.word : "Level complete!";
  elements.word.classList.toggle("long-word", Boolean(entry && entry.word.length > 12));
  elements.pronunciation.textContent = entry?.pronunciation || "";
  elements.clueActions.hidden = !entry;
  elements.revealDefinition.hidden = !entry?.definition;
  elements.definition.textContent = entry?.definition || "";
  showClue(elements.revealDefinition, elements.definitionPanel, "definition", false);
  showClue(elements.revealSentence, elements.example, "example sentence", false);
  if (entry) renderSentence(entry);
  else elements.sentence.replaceChildren();
  elements.remaining.textContent = `${remaining} remaining`;
  elements.next.disabled = remaining === 0;
  elements.levelUp.disabled = !levels.some((level) => level > session.level);
  elements.levelDown.disabled = !levels.some((level) => level < session.level);

  if (finished) {
    elements.status.textContent = "All words have been used. Restart Game to play again.";
  } else if (remaining === 0) {
    elements.status.textContent = "This level has no unseen words left. Choose another difficulty or restart.";
  } else {
    elements.status.textContent = "";
  }
}

function drawWord(level = session.level) {
  session.level = level;
  const remaining = remainingWords(level);
  const next = remaining[Math.floor(Math.random() * remaining.length)];
  session.current = next?.word || null;
  if (next) session.used.add(next.word);
  saveSession();
  render();
}

elements.next.addEventListener("click", () => drawWord());
elements.levelUp.addEventListener("click", () => {
  const level = availableLevels().find((level) => level > session.level);
  if (level !== undefined) drawWord(level);
});
elements.levelDown.addEventListener("click", () => {
  const level = availableLevels().reverse().find((level) => level < session.level);
  if (level !== undefined) drawWord(level);
});
elements.difficulty.addEventListener("change", () => drawWord(Number(elements.difficulty.value)));
elements.restart.addEventListener("click", () => {
  if (!window.confirm("Restart the game and put all words back in the word bank?")) return;
  session = freshSession();
  drawWord();
});

function showBank() {
  defaultButton.disabled = !customBank;
  if (session.current) render();
  else drawWord();
  if (bank.length === 0) {
    elements.word.textContent = "Word bank unavailable";
    elements.status.textContent = "Reload the page or import a custom word list.";
  }
}

function changeBank(words) {
  customBank = words;
  bank = words || defaultBank;
  wordsByName = new Map(bank.map((entry) => [entry.word, entry]));
  session = words ? freshSession() : readSession();
  try {
    if (words) sessionStorage.setItem(CUSTOM_KEY, JSON.stringify({ words }));
    else sessionStorage.removeItem(CUSTOM_KEY);
    sessionStorage.removeItem(`${CUSTOM_KEY}:progress`);
  } catch {
    // The selected list remains playable while the page is open.
  }
  showBank();
}

document.querySelector("#custom-form").addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const words = parseWords(wordInput.value);
    changeBank(words);
    customStatus.textContent = `Loaded ${words.length} custom words.`;
  } catch (error) {
    customStatus.textContent = error.message;
  }
});

defaultButton.addEventListener("click", () => {
  changeBank(null);
  customStatus.textContent = "Using built-in words.";
});

if (customBank) {
  wordInput.value = JSON.stringify({ words: customBank }, null, 2);
  customStatus.textContent = "Using custom words.";
}
showBank();

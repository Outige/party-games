const STORAGE_KEY = "party-starter:spelling-bee:v1";
const MAX_LEVEL = 5;
const bank = window.SPELLING_WORDS || [];
const wordsByName = new Map(bank.map((entry) => [entry.word, entry]));

const elements = {
  difficulty: document.querySelector("#difficulty"),
  word: document.querySelector("#word"),
  pronunciation: document.querySelector("#pronunciation"),
  example: document.querySelector("#example"),
  sentence: document.querySelector("#sentence"),
  remaining: document.querySelector("#remaining"),
  next: document.querySelector("#next-word"),
  levelUp: document.querySelector("#level-up"),
  restart: document.querySelector("#restart-game"),
  status: document.querySelector("#status"),
};

function freshSession() {
  return { level: 1, current: null, used: new Set() };
}

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (!saved || !Number.isInteger(saved.level) || saved.level < 1 || saved.level > MAX_LEVEL || !Array.isArray(saved.used)) {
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
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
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

function render() {
  const entry = wordsByName.get(session.current);
  const remaining = remainingWords(session.level).length;
  const finished = bank.length > 0 && bank.every((word) => session.used.has(word.word));
  elements.difficulty.value = String(session.level);
  elements.word.textContent = entry ? entry.word : "Level complete!";
  elements.word.classList.toggle("long-word", Boolean(entry && entry.word.length > 12));
  elements.pronunciation.textContent = entry?.pronunciation || "";
  elements.example.hidden = !entry;
  if (entry) renderSentence(entry);
  else elements.sentence.replaceChildren();
  elements.remaining.textContent = `${remaining} remaining`;
  elements.next.disabled = remaining === 0;
  elements.levelUp.disabled = session.level === MAX_LEVEL;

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
  if (session.level < MAX_LEVEL) drawWord(session.level + 1);
});
elements.difficulty.addEventListener("change", () => drawWord(Number(elements.difficulty.value)));
elements.restart.addEventListener("click", () => {
  if (!window.confirm("Restart the game and put all words back in the word bank?")) return;
  session = freshSession();
  drawWord();
});

if (!bank.length) {
  elements.word.textContent = "Word bank unavailable";
  elements.status.textContent = "Reload the page to try again.";
  elements.remaining.textContent = "—";
  elements.difficulty.disabled = true;
  elements.restart.disabled = true;
} else if (session.current) {
  render();
} else {
  drawWord();
}

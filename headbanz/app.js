"use strict";

const $ = (id) => document.getElementById(id);
const screens = ["setup-screen", "category-screen", "ready-screen", "play-screen"];
let deck = [];
let selectedCards = [];
let remaining = [];
let turnSeconds = 0;
let deadline = null;
let interval;

function updateTimer() {
  if (deadline === null) return true;
  const seconds = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
  $("timer").textContent = String(seconds);
  $("timer").classList.toggle("urgent", seconds <= 10);
  if (seconds > 0) return true;
  showReady("Time's up! Pass the phone.");
  return false;
}

function startTimer() {
  $("round-clock").hidden = turnSeconds === 0;
  if (!turnSeconds) return;
  deadline = performance.now() + turnSeconds * 1000;
  interval = window.setInterval(updateTimer, 100);
  updateTimer();
}

function showScreen(id, focusId) {
  for (const screen of screens) $(screen).hidden = screen !== id;
  $(focusId).focus();
}

function setError(message) {
  $("setup-error").textContent = message;
  $("setup-error").hidden = !message;
}

function validateDeck(data) {
  if (!data || typeof data !== "object" || Array.isArray(data) || !Array.isArray(data.cards) || data.cards.length < 2) {
    throw new Error('Cards must be a JSON object with a "cards" array containing at least two names.');
  }
  const cards = data.cards.map((card, index) => {
    const entry = typeof card === "string" ? { name: card, category: "Mixed" } : card;
    if (typeof entry?.name !== "string" || !entry.name.trim() ||
        typeof entry.category !== "string" || !entry.category.trim()) {
      throw new Error(`Card ${index + 1} needs a name and category.`);
    }
    const name = entry.name.trim();
    const category = entry.category.trim();
    if (name.length > 50 || category.length > 40) {
      throw new Error("Keep names to 50 characters and categories to 40 characters.");
    }
    return { name, category };
  });
  if (new Set(cards.map((card) => card.name.toLowerCase())).size !== cards.length) {
    throw new Error("Cards must be unique. Remove duplicate names from your deck.");
  }
  return cards;
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function showReady(message = "") {
  window.clearInterval(interval);
  deadline = null;
  $("round-clock").hidden = true;
  $("current-card").textContent = "";
  $("deck-status").textContent = message;
  $("start-round").textContent = remaining.length ? "Show card" : "Reshuffle and show card";
  showScreen("ready-screen", "start-round");
}

function drawNext() {
  if (!updateTimer()) return;
  const card = remaining.pop();
  if (!card) {
    showReady("You reached the end of the deck.");
    return;
  }
  $("current-card").textContent = card.name;
  $("card-category").textContent = card.category;
}

async function loadDeck(event) {
  event.preventDefault();
  if ($("start-game").disabled) return;
  setError("");
  $("start-game").disabled = true;
  try {
    const duration = $("use-timer").checked ? Number($("turn-duration").value) : 0;
    if ($("use-timer").checked && (!Number.isInteger(duration) || duration < 5 || duration > 600)) {
      throw new Error("Choose a timer duration from 5 to 600 seconds.");
    }
    let data;
    if (document.querySelector('input[name="deck"]:checked').value === "custom") {
      try { data = JSON.parse($("custom-json").value); }
      catch { throw new Error("Paste valid custom cards JSON."); }
    } else {
      let response;
      try { response = await fetch("cards.json", { cache: "no-store" }); }
      catch { throw new Error("Could not load cards.json. Use a local HTTP server or static host."); }
      if (!response.ok) throw new Error(`Could not load cards.json (HTTP ${response.status}).`);
      data = await response.json();
    }
    deck = validateDeck(data);
    turnSeconds = duration;
    const categories = [...new Set(deck.map((card) => card.category))].sort();
    $("category").replaceChildren(new Option("All categories", ""),
      ...categories.map((category) => new Option(category, category)));
    showScreen("category-screen", "category");
  } catch (error) {
    setError(error.message);
  } finally {
    $("start-game").disabled = false;
  }
}

$("setup-form").addEventListener("submit", loadDeck);
function syncTimerSetting() {
  const enabled = $("use-timer").checked;
  $("duration-wrap").hidden = !enabled;
  $("turn-duration").disabled = !enabled;
}
$("use-timer").addEventListener("change", syncTimerSetting);
syncTimerSetting();
for (const input of document.querySelectorAll('input[name="deck"]')) {
  input.addEventListener("change", () => {
    $("custom-wrap").hidden = input.value !== "custom";
    setError("");
  });
}
$("choose-category").addEventListener("click", () => {
  const category = $("category").value;
  selectedCards = category ? deck.filter((card) => card.category === category) : deck;
  remaining = shuffle([...selectedCards]);
  showReady();
});
$("back-to-setup").addEventListener("click", () => showScreen("setup-screen", "start-game"));
$("change-category").addEventListener("click", () => showScreen("category-screen", "category"));
$("start-round").addEventListener("click", () => {
  if (!remaining.length) remaining = shuffle([...selectedCards]);
  showScreen("play-screen", "pass-card");
  startTimer();
  drawNext();
});
$("pass-card").addEventListener("click", drawNext);
$("correct-card").addEventListener("click", drawNext);
$("end-turn").addEventListener("click", () => showReady("Pass the phone when you're ready."));

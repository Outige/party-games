"use strict";

const $ = (id) => document.getElementById(id);
const ROUND_MS = 30000;
const game = {
  cards: [], remainingCards: [], lastCard: -1, currentCardIndex: -1,
  activeColour: "blue", timer: null, deadline: 0, audio: null,
};

function setError(message) {
  const error = $("setup-error");
  error.textContent = message;
  error.hidden = !message;
  if (message) error.scrollIntoView({ block: "nearest" });
}

function validateCards(data) {
  if (!data || typeof data !== "object" || !Array.isArray(data.cards) || data.cards.length === 0) {
    throw new Error('Cards must be a JSON object with a non-empty "cards" array.');
  }
  data.cards.forEach((card, index) => {
    if (!card || typeof card !== "object" || Array.isArray(card)) {
      throw new Error(`Card ${index + 1} must be an object with "blue" and "yellow" arrays.`);
    }
    for (const colour of ["blue", "yellow"]) {
      if (!Array.isArray(card[colour]) || card[colour].length !== 5 || card[colour].some((prompt) => typeof prompt !== "string" || !prompt.trim())) {
        throw new Error(`Card ${index + 1} needs exactly five non-empty text prompts in its "${colour}" array.`);
      }
    }
  });
  return data.cards;
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function refillDeck() {
  game.remainingCards = shuffle(game.cards.map((_, index) => index));
  if (game.remainingCards.length > 1 && game.remainingCards[game.remainingCards.length - 1] === game.lastCard) {
    [game.remainingCards[0], game.remainingCards[game.remainingCards.length - 1]] = [game.remainingCards[game.remainingCards.length - 1], game.remainingCards[0]];
  }
}

function drawCard() {
  if (game.remainingCards.length === 0) refillDeck();
  game.currentCardIndex = game.remainingCards.pop();
  game.lastCard = game.currentCardIndex;
}

function renderCardFace() {
  const prompts = game.cards[game.currentCardIndex][game.activeColour];
  const list = $("prompts");
  list.replaceChildren();
  prompts.forEach((prompt) => {
    const item = document.createElement("li");
    item.textContent = prompt;
    list.append(item);
  });
  $("card-colour").textContent = `${game.activeColour.toUpperCase()} SIDE`;
  $("game-card").classList.toggle("yellow", game.activeColour === "yellow");
  $("flip-card").textContent = `Flip to ${game.activeColour === "blue" ? "Yellow" : "Blue"} side ↻`;
}

function primeAudio() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!game.audio) game.audio = new AudioContext();
    game.audio.resume().catch(() => {});
    const oscillator = game.audio.createOscillator();
    const gain = game.audio.createGain();
    gain.gain.value = 0;
    oscillator.connect(gain).connect(game.audio.destination);
    oscillator.start();
    oscillator.stop(game.audio.currentTime + 0.01);
  } catch (error) { /* Audio is optional on unsupported devices. */ }
}

function playTimeUpSound() {
  try {
    if (!game.audio) return;
    game.audio.resume().catch(() => {});
    const now = game.audio.currentTime;
    [0, 0.18, 0.36].forEach((offset, index) => {
      const oscillator = game.audio.createOscillator();
      const gain = game.audio.createGain();
      oscillator.type = "square";
      oscillator.frequency.value = index === 2 ? 620 : 780;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.16, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
      oscillator.connect(gain).connect(game.audio.destination);
      oscillator.start(now + offset);
      oscillator.stop(now + offset + 0.15);
    });
  } catch (error) { /* Visual time-up state still works. */ }
  if (navigator.vibrate) navigator.vibrate([150, 90, 150]);
}

function updateTimer() {
  const remaining = Math.max(0, game.deadline - performance.now());
  $("timer").textContent = String(Math.ceil(remaining / 1000));
  $("timer").classList.toggle("urgent", remaining <= 10000);
  $("timer-progress").style.width = `${remaining / ROUND_MS * 100}%`;
  if (remaining === 0) {
    window.clearInterval(game.timer);
    game.timer = null;
    $("round-status").textContent = "Time's up!";
    playTimeUpSound();
    $("draw-next").disabled = false;
  }
}

function startCard() {
  primeAudio();
  drawCard();
  game.activeColour = Math.random() < 0.5 ? "blue" : "yellow";
  renderCardFace();
  $("round-status").textContent = "";
  $("draw-next").disabled = true;
  game.deadline = performance.now() + ROUND_MS;
  updateTimer();
  game.timer = window.setInterval(updateTimer, 100);
}

async function startDeck(event) {
  event.preventDefault();
  if ($("draw-first").disabled) return;
  setError("");
  $("draw-first").disabled = true;
  try {
    let data;
    if (document.querySelector('input[name="card-source"]:checked').value === "custom") {
      try { data = JSON.parse($("custom-cards").value); }
      catch { throw new Error("Paste valid custom cards JSON."); }
    } else {
      let response;
      try { response = await fetch("cards.json"); }
      catch { throw new Error("Could not load the party deck. Open the game through a static server."); }
      if (!response.ok) throw new Error("Could not load the party deck.");
      data = await response.json();
    }
    game.cards = validateCards(data);
    game.remainingCards = [];
    game.lastCard = -1;
    $("setup-screen").hidden = true;
    $("round-screen").hidden = false;
    document.body.classList.add("in-round");
    startCard();
    $("flip-card").focus();
    window.scrollTo(0, 0);
  } catch (error) {
    setError(error.message);
  } finally {
    $("draw-first").disabled = false;
  }
}

$("setup-form").addEventListener("submit", startDeck);
for (const input of document.querySelectorAll('input[name="card-source"]')) {
  input.addEventListener("change", () => {
    $("custom-cards-wrap").hidden = input.value !== "custom";
    setError("");
  });
}
$("flip-card").addEventListener("click", () => {
  game.activeColour = game.activeColour === "blue" ? "yellow" : "blue";
  renderCardFace();
});
$("draw-next").addEventListener("click", () => {
  if (game.timer !== null) return;
  startCard();
  $("flip-card").focus();
});
$("change-deck").addEventListener("click", () => {
  window.clearInterval(game.timer);
  game.timer = null;
  $("round-screen").hidden = true;
  $("setup-screen").hidden = false;
  document.body.classList.remove("in-round");
  $("draw-first").focus();
});

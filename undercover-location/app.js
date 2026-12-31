"use strict";

const $ = id => document.getElementById(id);
const transitions = {
  setup: ["reveal"],
  reveal: ["reveal", "ready"],
  ready: ["active"],
  active: ["accuse", "guess-confirm", "final-vote"],
  accuse: ["active", "results"],
  "guess-confirm": ["active", "guess", "final-vote"],
  guess: ["results"],
  "final-vote": ["results"],
  results: ["reveal"],
};

const enteredNames = [];
let settings;
let round;
let phase = "setup";
let locationQueue = [];
let previousLocation;
let clock;
let audio;
let timer = null;
let wakeLock;
let wakeRequest = false;

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function button(text, onClick, secondary = false) {
  const element = node("button", text, secondary ? "secondary" : undefined);
  element.type = "button";
  element.addEventListener("click", onClick);
  return element;
}

function show(next, title, ...content) {
  if (!transitions[phase].includes(next)) throw new Error("Invalid round transition.");
  phase = next;
  $("setup").hidden = true;
  $("round-title").textContent = title;
  $("round-content").replaceChildren(...content);
  $("round").hidden = false;
  $("round-title").focus();
  syncWakeLock();
}

function drawLocation() {
  if (locationQueue.length === 0) {
    locationQueue = shufflePhrases(UNDERCOVER_LOCATIONS);
    if (locationQueue.at(-1) === previousLocation && locationQueue.length > 1) {
      [locationQueue[0], locationQueue[locationQueue.length - 1]] = [locationQueue.at(-1), locationQueue[0]];
    }
  }
  previousLocation = locationQueue.pop();
  return previousLocation;
}

function deal() {
  const { players, duration } = settings;
  const location = drawLocation();
  const outsider = Math.floor(Math.random() * players.length);
  const roles = shufflePhrases(location.roles);
  round = {
    location, outsider, player: 0, first: Math.floor(Math.random() * players.length),
    roles: players.map((_, index) => index === outsider ? null : roles.pop()),
    remaining: duration, deadline: 0, lastRemaining: duration + 1,
    alerts: new Set(),
  };
  passPhone();
}

function passPhone() {
  const player = round.player;
  show("reveal", "Pass to " + settings.players[player], button("Reveal card", () => {
    if (phase !== "reveal" || round.player !== player) return;
    const role = round.roles[player];
    const card = node("div", undefined, "panel");
    if (role === null) {
      card.append(node("h3", "You are undercover"));
    } else {
      card.append(node("h3", round.location.name), node("p", "Your role is " + role + "."));
    }
    const last = player === settings.players.length - 1;
    $("round-content").replaceChildren(card, button(last ? "Finish dealing" : "Next player", () => {
      $("round-content").replaceChildren();
      round.player++;
      if (last) ready();
      else passPhone();
    }));
    card.tabIndex = -1;
    card.focus();
  }));
}

function ready() {
  show("ready", settings.players[round.first] + " asks first", button("Start timer", () => {
    enableAudio();
    beginTimer();
  }));
}

function enableAudio() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audio ||= new AudioContext();
    audio.resume().catch(() => {});
  } catch {
    // The visual timer is always available.
  }
}

function tone(expired = false) {
  if (audio?.state !== "running") return;
  const now = audio.currentTime;
  for (const [offset, frequency] of expired ? [[0, 600], [.18, 400], [.36, 260]] : [[0, 720]]) {
    const start = now + offset;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.075, start);
    gain.gain.exponentialRampToValueAtTime(.001, start + .14);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + .15);
  }
}

function clockRunning() {
  return phase === "active" || phase === "guess-confirm";
}

async function syncWakeLock() {
  if (!clockRunning() || document.hidden) {
    if (wakeLock) {
      const previous = wakeLock;
      wakeLock = null;
      previous.release().catch(() => {});
    }
    return;
  }
  if (!navigator.wakeLock || wakeRequest || (wakeLock && !wakeLock.released)) return;
  wakeRequest = true;
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (clockRunning() && !document.hidden) wakeLock = lock;
    else await lock.release();
  } catch {
    // Some browsers or device settings disallow wake locks.
  } finally {
    wakeRequest = false;
  }
}

function stopClock() {
  window.clearInterval(timer);
  timer = null;
}

function displayTime(ms) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  clock.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function updateClock() {
  if (!clockRunning()) return false;
  round.remaining = Math.max(0, round.deadline - Date.now());
  displayTime(round.remaining);
  const crossed = [180000, 120000, 60000].filter(mark =>
    round.lastRemaining > mark && round.remaining <= mark && !round.alerts.has(mark));
  for (const mark of crossed) round.alerts.add(mark);
  round.lastRemaining = round.remaining;

  if (round.remaining === 0) {
    stopClock();
    tone(true);
    vote(true);
    return false;
  }
  if (crossed.length) tone();
  return true;
}

function beginTimer() {
  round.deadline = Date.now() + round.remaining;
  activeScreen();
  if (updateClock()) timer = window.setInterval(updateClock, 100);
}

function publicLocations() {
  const details = node("details", undefined, "panel");
  const list = node("ul", undefined, "locations");
  for (const { name } of [...UNDERCOVER_LOCATIONS].sort((a, b) => a.name.localeCompare(b.name))) {
    list.append(node("li", name));
  }
  details.append(node("summary", "Locations"), list);
  return details;
}

function makeClock() {
  clock = node("div", undefined, "clock");
  clock.setAttribute("role", "timer");
  clock.setAttribute("aria-label", "Time remaining");
  displayTime(round.remaining);
  return clock;
}

function activeScreen() {
  show("active", "Round in progress", makeClock(),
    button("Accuse", () => { if (updateClock()) { stopClock(); vote(false); } }),
    button("Guess location", () => { if (updateClock()) confirmGuess(); }, true),
    publicLocations());
}

function selection(label, values, buttonText, action, isLocationList = false) {
  const form = node("form");
  const fields = node("fieldset", undefined, isLocationList ? "choices locations" : "choices");
  fields.append(node("legend", label));
  const confirm = node("button", buttonText);
  confirm.type = "submit";
  confirm.disabled = true;
  let selected = null;
  for (const [index, value] of values.entries()) {
    const row = node("label");
    const input = node("input");
    input.type = "radio";
    input.name = "selection";
    input.addEventListener("change", () => {
      selected = index;
      confirm.disabled = false;
    });
    row.append(input, node("span", value));
    fields.append(row);
  }
  form.append(fields, confirm);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (selected !== null) action(selected);
  });
  return form;
}

function vote(final) {
  const options = selection("Choose the agreed suspect", settings.players, "Confirm accusation", index => {
    const caught = index === round.outsider;
    results(!caught, caught ? "The group caught the undercover player." : "The group accused an innocent player.");
  });
  show(final ? "final-vote" : "accuse", final ? "Time’s up" : "Timer paused",
    node("p", "Discuss aloud. Everyone except the suspect must agree."),
    options,
    final
      ? button("No agreement", () => results(true, "The group could not agree on a suspect."), true)
      : button("Resume", beginTimer, true));
}

function confirmGuess() {
  show("guess-confirm", "Reveal the undercover player?", makeClock(),
    node("p", "Confirming stops the timer, reveals the undercover player and locks in a location guess."),
    button("Reveal and guess", () => { if (updateClock()) { stopClock(); guessLocation(); } }),
    button("Cancel", () => { if (updateClock()) activeScreen(); }, true));
}

function guessLocation() {
  const names = UNDERCOVER_LOCATIONS.map(location => location.name).sort((a, b) => a.localeCompare(b));
  show("guess", settings.players[round.outsider] + " is undercover",
    selection("Choose a location", names, "Confirm guess", index => {
      const correct = names[index] === round.location.name;
      results(correct, correct ? "The location guess was correct." : "The location guess was incorrect.");
    }, true));
}

function results(outsiderWins, reason) {
  const summary = node("div", undefined, "panel");
  summary.append(node("p", reason), node("p", "Undercover player: " + settings.players[round.outsider]),
    node("p", "Location: " + round.location.name));
  const home = node("a", "End game");
  home.href = "../index.html";
  show("results", outsiderWins ? "Undercover wins" : "The group wins", summary,
    button("Next round", deal), home);
}

function renderNameFields() {
  const count = Number($("player-count").value);
  if (!Number.isInteger(count) || count < 3 || count > 10) return;
  const names = Array.from({ length: count }, (_, i) => {
    const label = node("label", "Player " + (i + 1));
    const input = node("input");
    input.type = "text";
    input.value = enteredNames[i] || "";
    input.maxLength = 40;
    input.addEventListener("input", () => { enteredNames[i] = input.value; });
    label.append(input);
    return label;
  });
  $("names").replaceChildren(...names);
}

$("player-count").addEventListener("input", renderNameFields);
$("settings").addEventListener("submit", event => {
  event.preventDefault();
  if (phase !== "setup") return;
  const count = $("player-count").valueAsNumber;
  const minutes = $("duration").valueAsNumber;
  if (!Number.isInteger(count) || count < 3 || count > 10 ||
      !Number.isSafeInteger(minutes) || minutes < 1) return;
  const players = Array.from({ length: count }, (_, i) => enteredNames[i]?.trim() || "Player " + (i + 1));
  settings = { players, duration: minutes * 60000 };
  deal();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateClock();
  syncWakeLock();
});
renderNameFields();

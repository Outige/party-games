"use strict";

const STORAGE_KEY = "party-starter:password:things:v1";
const word = document.getElementById("word");
const next = document.getElementById("next-phrase");
const status = document.getElementById("deck-status");

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved?.order) && saved.order.length === PASSWORD_WORDS.length &&
        new Set(saved.order).size === saved.order.length &&
        saved.order.every(index => Number.isInteger(index) && index >= 0 && index < PASSWORD_WORDS.length) &&
        Number.isInteger(saved.position) && saved.position >= 0 && saved.position < saved.order.length) {
      return saved;
    }
  } catch {
    // In-memory play still works when storage is unavailable.
  }
  return null;
}

let session = readSession() || {
  order: shufflePhrases(PASSWORD_WORDS.map((_, index) => index)),
  position: 0,
};

function render() {
  word.textContent = PASSWORD_WORDS[session.order[session.position]];
  next.disabled = session.position === session.order.length - 1;
  status.hidden = !next.disabled;
}

function saveSession() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // The current page still deals without repeats.
  }
}

next.addEventListener("click", () => {
  if (session.position >= session.order.length - 1) return;
  session.position++;
  saveSession();
  render();
});

window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  session = readSession() || session;
  render();
});

saveSession();
render();

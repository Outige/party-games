"use strict";

const $ = id => document.getElementById(id);
const draw = makePhraseDraw();
let deck = [];
const contributions = [];

$("deck-form").addEventListener("submit", event => {
  event.preventDefault();
  const raw = $("custom-json").value.trim();
  try {
    deck = raw ? parsePhraseDeck(raw) : CHARADES_PHRASES;
    $("setup-error").hidden = true;
    $("setup").hidden = true;
    $("contributions").hidden = false;
    $("contribute-title").focus();
  } catch (error) {
    $("setup-error").textContent = error.message;
    $("setup-error").hidden = false;
  }
});

function saveContributions() {
  const input = $("additional-phrases");
  const phrases = input.value.split(/\r?\n/).map(phrase => phrase.trim()).filter(Boolean);
  if (phrases.some(phrase => phrase.length > 120)) {
    $("contribution-status").textContent = "Keep each phrase to 120 characters.";
    input.focus();
    return false;
  }
  contributions.push(...phrases);
  input.value = "";
  $("contribution-status").textContent = phrases.length ? "Saved. Pass the phone." : "";
  return true;
}

$("contribution-form").addEventListener("submit", event => {
  event.preventDefault();
  if (saveContributions()) $("additional-phrases").focus();
});

function showNext() {
  $("phrase").textContent = draw.next();
}

$("start").addEventListener("click", () => {
  if (!saveContributions()) return;
  draw.reset(deck, contributions);
  $("contributions").hidden = true;
  $("play").hidden = false;
  showNext();
  $("next-phrase").focus();
});
$("next-phrase").addEventListener("click", showNext);

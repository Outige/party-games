"use strict";

const $ = id => document.getElementById(id);
const draw = makePhraseDraw();
let audio;
let deadline = null;
let timer;
let nextTick;

function enableAudio() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      audio ||= new AudioContext();
      audio.resume().catch(() => {});
    }
  } catch {
    // The visual round ending still works.
  }
}

function tick() {
  if (audio?.state !== "running") return;
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.setValueAtTime(980, now);
  oscillator.frequency.exponentialRampToValueAtTime(420, now + 0.035);
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.04);
}

function boom() {
  if (audio?.state !== "running") return;
  const now = audio.currentTime;
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.85), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2300, now);
  filter.frequency.exponentialRampToValueAtTime(85, now + 0.8);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.4, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
  noise.connect(filter).connect(gain).connect(audio.destination);
  noise.start(now);

  const rumble = audio.createOscillator();
  const bass = audio.createGain();
  rumble.frequency.setValueAtTime(135, now);
  rumble.frequency.exponentialRampToValueAtTime(34, now + 0.7);
  bass.gain.setValueAtTime(0.27, now);
  bass.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
  rumble.connect(bass).connect(audio.destination);
  rumble.start(now);
  rumble.stop(now + 0.8);
}

function endRound() {
  deadline = null;
  window.clearInterval(timer);
  $("phrase").textContent = "Boom!";
  $("card").classList.add("expired");
  $("next-phrase").hidden = true;
  $("round-end").hidden = false;
  $("new-round").focus();
  boom();
}

function updateRound() {
  if (deadline === null) return;
  const now = performance.now();
  if (now >= deadline) {
    endRound();
    return;
  }
  if (now >= nextTick) {
    tick();
    nextTick = now + 710 + Math.random() * 110;
  }
}

function startRound() {
  enableAudio();
  window.clearInterval(timer);
  const now = performance.now();
  deadline = now + 30000 + Math.random() * 45000;
  nextTick = now + 550;
  $("setup").hidden = true;
  $("play").hidden = false;
  $("round-end").hidden = true;
  $("next-phrase").hidden = false;
  $("card").classList.remove("expired");
  $("phrase").textContent = draw.next();
  $("next-phrase").focus();
  timer = window.setInterval(updateRound, 35);
}

$("deck-form").addEventListener("submit", event => {
  event.preventDefault();
  const raw = $("custom-json").value.trim();
  try {
    draw.reset(raw ? parsePhraseDeck(raw) : CATCHPHRASE_PHRASES);
    $("setup-error").hidden = true;
    startRound();
  } catch (error) {
    $("setup-error").textContent = error.message;
    $("setup-error").hidden = false;
  }
});
$("next-phrase").addEventListener("click", () => {
  updateRound();
  if (deadline !== null) $("phrase").textContent = draw.next();
});
$("new-round").addEventListener("click", startRound);
$("change-deck").addEventListener("click", () => {
  $("play").hidden = true;
  $("setup").hidden = false;
  $("deck-form").querySelector('button[type="submit"]').focus();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateRound();
});

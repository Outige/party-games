"use strict";

const $ = id => document.getElementById(id);
const draw = makePhraseDraw();
let audio;
let deadline = null;
let timer;
let nextTick;
let fuseRange = [30, 90];
let startedAt;

function syncSoundButton() {
  $("resume-sound").hidden = deadline === null || audio?.state === "running";
}

function enableAudio(preview = false) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    // Where supported, route game audio through the device's media playback session.
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch { /* Keep the browser's default audio routing. */ }
    if (!audio || audio.state === "closed") {
      audio = new AudioContext();
      audio.addEventListener("statechange", syncSoundButton);
    }
    if (audio.state === "running") {
      if (preview) tick(0.65);
      syncSoundButton();
      return;
    }
    // Schedule an audible buffer inside the tap handler as well as requesting resume.
    const resumed = audio.resume();
    if (preview) tick(0.65);
    resumed.then(syncSoundButton, syncSoundButton);
  } catch {
    syncSoundButton();
  }
}

function tick(pressure) {
  if (!audio || audio.state === "closed") return;
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.setValueAtTime(980 + pressure * 300, now);
  oscillator.frequency.exponentialRampToValueAtTime(420, now + 0.035);
  gain.gain.setValueAtTime(0.10 + pressure * 0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.075);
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
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  noise.start(now);

  const rumble = audio.createOscillator();
  const bass = audio.createGain();
  rumble.frequency.setValueAtTime(135, now);
  rumble.frequency.exponentialRampToValueAtTime(34, now + 0.7);
  bass.gain.setValueAtTime(0.27, now);
  bass.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
  rumble.connect(bass);
  bass.connect(audio.destination);
  rumble.start(now);
  rumble.stop(now + 0.8);
}

function endRound() {
  deadline = null;
  syncSoundButton();
  window.clearInterval(timer);
  $("phrase").textContent = "Boom!";
  $("fuse-indicator").hidden = true;
  $("card").classList.add("expired");
  $("next-phrase").hidden = true;
  $("round-end").hidden = false;
  $("new-round").focus();
  boom();
  navigator.vibrate?.([140, 50, 200]);
}

function updateRound() {
  if (deadline === null) return;
  const now = performance.now();
  if (now >= deadline) {
    endRound();
    return;
  }
  if (now >= nextTick) {
    // Ramp up from elapsed time relative to the public range, independently of the hidden deadline.
    const pressure = Math.min(1, (now - startedAt) / (fuseRange[1] * 1000));
    if (audio?.state === "running") tick(pressure);
    $("fuse-indicator").style.setProperty("--pulse", (0.85 - 0.47 * pressure) + "s");
    nextTick = now + 790 - 470 * pressure + Math.random() * 85;
  }
}

function startRound() {
  window.clearInterval(timer);
  const [earliest, latest] = fuseRange;
  startedAt = performance.now();
  deadline = startedAt + (earliest + Math.random() * (latest - earliest)) * 1000;
  enableAudio(audio?.state !== "running");
  syncSoundButton();
  nextTick = startedAt + Math.min(500, earliest * 500);
  $("fuse-indicator").style.setProperty("--pulse", "0.85s");
  $("fuse-indicator").hidden = false;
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
    const bounds = [Number($("fuse-min").value), Number($("fuse-max").value)];
    if (bounds.some(value => !Number.isSafeInteger(value) || value < 1)) {
      throw new Error("Enter a positive whole number of seconds for each fuse time.");
    }
    if (bounds[0] > bounds[1]) throw new Error("The shortest fuse must be at most the longest fuse.");
    draw.reset(raw ? parsePhraseDeck(raw) : CATCHPHRASE_PHRASES);
    fuseRange = bounds;
    $("setup-error").hidden = true;
    startRound();
  } catch (error) {
    $("setup-error").textContent = error.message;
    $("setup-error").hidden = false;
  }
});
$("next-phrase").addEventListener("click", () => {
  if (deadline !== null && audio?.state !== "running") enableAudio(true);
  updateRound();
  if (deadline !== null) $("phrase").textContent = draw.next();
});
$("resume-sound").addEventListener("click", () => enableAudio(true));
$("test-sound").addEventListener("click", () => {
  enableAudio(true);
  const status = $("sound-status");
  status.textContent = "If you didn't hear a tick, turn up your media volume.";
  status.hidden = false;
});
$("new-round").addEventListener("click", startRound);
$("change-deck").addEventListener("click", () => {
  $("play").hidden = true;
  $("setup").hidden = false;
  $("deck-form").querySelector('button[type="submit"]').focus();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    if (deadline !== null && audio?.state === "suspended") enableAudio();
    syncSoundButton();
    updateRound();
  }
});

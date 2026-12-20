"use strict";

const VERSION = 1;
const ALGORITHM = "secret-santa-hmac-sha256-v1";
const MAX_PARTICIPANTS = 200;
const MAX_NAME = 100;
const MAX_LABEL = 120;
const MAX_TITLE = 120;
const MAX_TOKEN = 4096;
const SEED_PATTERN = /^[0-9a-f]{64}$/i;
const encoder = new TextEncoder();

function nameKey(name) {
  return name.normalize("NFC").toLowerCase();
}

function labelParticipants(participants) {
  const counts = new Map();
  for (const { name } of participants) {
    const key = nameKey(name);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const used = new Set(counts.keys());
  const suffixes = new Map();
  return participants.map((person) => {
    const key = nameKey(person.name);
    let label = person.name;
    if (counts.get(key) > 1) {
      let suffix = suffixes.get(key) || 1;
      do {
        label = `${person.name} (${suffix++})`;
      } while (used.has(nameKey(label)));
      suffixes.set(key, suffix);
      used.add(nameKey(label));
    }
    return { ...person, label };
  });
}

function validText(value, maxLength, allowEmpty = false) {
  return typeof value === "string" && value.length <= maxLength &&
    value === value.trim() && (allowEmpty || value.length > 0);
}

function canonicalConfiguration(title, participants, exclusions, seed) {
  if (!validText(title, MAX_TITLE, true)) throw new Error("Enter a valid draw name.");
  if (participants.length < 2 || participants.length > MAX_PARTICIPANTS) {
    throw new Error(`Enter between 2 and ${MAX_PARTICIPANTS} participants.`);
  }
  if (participants.some(({ name }) => !validText(name, MAX_NAME))) {
    throw new Error(`Each participant needs a name of up to ${MAX_NAME} characters.`);
  }
  if (seed && !SEED_PATTERN.test(seed)) throw new Error("Use a 64-character hexadecimal seed or leave it blank.");

  const ids = new Map(participants.map((person, index) => [person.id, index]));
  if (ids.size !== participants.length) throw new Error("Participant IDs must be unique.");
  const rules = new Map();
  for (const [giver, recipient] of exclusions) {
    if (!ids.has(giver) || !ids.has(recipient) || giver === recipient) {
      throw new Error("Choose two different named participants for every exclusion.");
    }
    const pair = [ids.get(giver), ids.get(recipient)];
    rules.set(pair.join(","), pair);
  }
  return {
    algorithm: ALGORITHM,
    title,
    participants: participants.map(({ name }, id) => ({ id, name })),
    exclusions: [...rules.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    seed: seed.toLowerCase(),
  };
}

function secureWord() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

async function seededWordSource(configuration) {
  if (!crypto.subtle) throw new Error("Reproducible draws require HTTPS or localhost.");
  const { seed, ...canonical } = configuration;
  const keyBytes = Uint8Array.from(seed.match(/../g), (byte) => parseInt(byte, 16));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const prefix = encoder.encode(JSON.stringify(canonical));
  const input = new Uint8Array(prefix.length + 4);
  input.set(prefix);
  const counterView = new DataView(input.buffer);
  let counter = 0;
  let block = new DataView(new ArrayBuffer(0));
  let offset = 0;

  return async () => {
    if (offset >= block.byteLength) {
      counterView.setUint32(prefix.length, counter++);
      block = new DataView(await crypto.subtle.sign("HMAC", key, input));
      offset = 0;
    }
    const word = block.getUint32(offset);
    offset += 4;
    return word;
  };
}

async function randomInteger(limit, nextWord) {
  const range = 2 ** 32;
  const cutoff = range - range % limit;
  let word;
  do {
    word = await nextWord();
  } while (word >= cutoff);
  return word % limit;
}

async function shuffle(values, nextWord) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = await randomInteger(index + 1, nextWord);
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

async function generateAssignments(configuration) {
  const ids = configuration.participants.map(({ id }) => id);
  const nextWord = configuration.seed ? await seededWordSource(configuration) : secureWord;

  if (configuration.exclusions.length === 0) {
    let recipients;
    do {
      recipients = await shuffle(ids, nextWord);
    } while (recipients.some((recipient, index) => recipient === ids[index]));
    return new Map(ids.map((giver, index) => [giver, recipients[index]]));
  }

  const prohibited = new Set(configuration.exclusions.map((pair) => pair.join(",")));
  const edges = new Map();
  for (const giver of ids) {
    const allowed = ids.filter((recipient) => giver !== recipient && !prohibited.has(`${giver},${recipient}`));
    edges.set(giver, await shuffle(allowed, nextWord));
  }
  const owners = new Map();

  function match(giver, visited) {
    for (const recipient of edges.get(giver)) {
      if (visited.has(recipient)) continue;
      visited.add(recipient);
      if (!owners.has(recipient) || match(owners.get(recipient), visited)) {
        owners.set(recipient, giver);
        return true;
      }
    }
    return false;
  }

  for (const giver of await shuffle(ids, nextWord)) {
    if (!match(giver, new Set())) {
      throw new Error("These exclusions make a complete draw impossible. Remove or change some exclusions and try again.");
    }
  }
  return new Map([...owners].map(([recipient, giver]) => [giver, recipient]));
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function createToken(title, giver, recipient) {
  const payload = { v: VERSION, giver, recipient };
  if (title) payload.title = title;
  return `v${VERSION}.${base64url(encoder.encode(JSON.stringify(payload)))}`;
}

function parseToken(fragment) {
  if (typeof fragment !== "string" || fragment.length > MAX_TOKEN) throw new Error("Invalid link");
  const match = /^#?v1\.([A-Za-z0-9_-]+)$/.exec(fragment);
  if (!match) throw new Error("Invalid link");
  const encoded = match[1];
  const bytes = Uint8Array.from(atob(encoded.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
  if (base64url(bytes) !== encoded) throw new Error("Invalid link");
  const payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      Object.keys(payload).some((key) => !["v", "title", "giver", "recipient"].includes(key)) ||
      payload.v !== VERSION || !validText(payload.giver, MAX_LABEL) || !validText(payload.recipient, MAX_LABEL) ||
      nameKey(payload.giver) === nameKey(payload.recipient) ||
      (Object.hasOwn(payload, "title") && !validText(payload.title, MAX_TITLE, true))) {
    throw new Error("Invalid link");
  }
  return payload;
}

function importConfiguration(data) {
  if (!data || data.algorithm !== ALGORITHM || !Array.isArray(data.participants) ||
      !Array.isArray(data.exclusions) || typeof data.seed !== "string" || !SEED_PATTERN.test(data.seed) ||
      data.participants.some((person, index) => !person || person.id !== index) ||
      data.exclusions.some((pair) => !Array.isArray(pair) || pair.length !== 2)) {
    throw new Error("Choose a valid Secret Santa recovery configuration.");
  }
  return canonicalConfiguration(data.title, data.participants, data.exclusions, data.seed);
}

function init() {
  const $ = (id) => document.getElementById(id);
  const form = $("draw-form");
  const list = $("participants");
  const exclusionsList = $("exclusions");
  let nextId = 0;
  let activeConfiguration = null;
  let assignment = null;

  function makeButton(text, className, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    if (label) button.setAttribute("aria-label", label);
    return button;
  }

  function readParticipants() {
    return [...list.querySelectorAll("input")].map((input) => ({
      id: Number(input.dataset.id),
      name: input.value.trim(),
    }));
  }

  function readExclusions() {
    return [...exclusionsList.children].map((row) => [...row.querySelectorAll("select")].map((select) =>
      select.value === "" ? null : Number(select.value)));
  }

  function updateExclusionOptions(select, named, selected = select.value) {
    select.replaceChildren(new Option("Choose person", ""));
    for (const person of named) select.add(new Option(person.label, String(person.id)));
    select.value = named.some(({ id }) => String(id) === selected) ? selected : "";
  }

  function updateParticipants() {
    const participants = readParticipants();
    const named = labelParticipants(participants.filter(({ name }) => name));
    const labels = new Map(named.map((person) => [person.id, person]));
    $("participant-count").textContent = `${named.length} named`;
    $("add-participant").disabled = participants.length >= MAX_PARTICIPANTS;
    $("add-exclusion").disabled = named.length < 2;

    [...list.children].forEach((row, index) => {
      row.querySelector("input").setAttribute("aria-label", `Participant ${index + 1}`);
      const remove = row.querySelector("button");
      remove.disabled = participants.length <= 2;
      remove.setAttribute("aria-label", `Remove participant ${index + 1}`);
      const label = row.querySelector(".resolved-label");
      const person = labels.get(participants[index].id);
      label.hidden = !person || person.label === person.name;
      label.textContent = label.hidden ? "" : `Link name: ${person.label}`;
    });

    for (const select of exclusionsList.querySelectorAll("select")) {
      updateExclusionOptions(select, named);
    }
  }

  function addParticipant(name = "") {
    if (list.children.length >= MAX_PARTICIPANTS) return;
    const row = document.createElement("div");
    row.className = "person-row";
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = MAX_NAME;
    input.autocomplete = "off";
    input.placeholder = "Name";
    input.dataset.id = String(nextId++);
    input.value = name;
    input.setAttribute("aria-describedby", "name-hint");
    input.addEventListener("input", updateParticipants);
    input.addEventListener("paste", (event) => {
      const text = event.clipboardData?.getData("text") || "";
      if (!/[\r\n]/.test(text)) return;
      event.preventDefault();
      const names = text.split(/\r\n|\r|\n/).map((value) => value.trim()).filter(Boolean);
      if (!names.length) return;
      const emptyInputs = [...list.querySelectorAll("input")].filter((other) => other !== input && !other.value.trim());
      if (names.length > 1 + emptyInputs.length + MAX_PARTICIPANTS - list.children.length || names.some((value) => value.length > MAX_NAME)) {
        showError(`Paste up to ${MAX_PARTICIPANTS} participants in total, with names up to ${MAX_NAME} characters.`);
        return;
      }
      input.value = names.shift();
      for (const value of names) {
        const empty = emptyInputs.shift();
        if (empty) empty.value = value;
        else addParticipant(value);
      }
      updateParticipants();
      clearError();
    });
    const remove = makeButton("×", "secondary remove");
    remove.addEventListener("click", () => {
      const id = Number(input.dataset.id);
      for (const exclusion of [...exclusionsList.children]) {
        if ([...exclusion.querySelectorAll("select")].some((select) => select.value === String(id))) exclusion.remove();
      }
      row.remove();
      updateParticipants();
    });
    const resolvedLabel = document.createElement("span");
    resolvedLabel.className = "resolved-label hint";
    resolvedLabel.hidden = true;
    row.append(input, remove, resolvedLabel);
    list.append(row);
    return input;
  }

  function addExclusion(pair = [null, null]) {
    const row = document.createElement("div");
    row.className = "exclusion-row";
    const giver = document.createElement("select");
    giver.setAttribute("aria-label", "Giver");
    const recipient = document.createElement("select");
    recipient.setAttribute("aria-label", "Excluded recipient");
    const separator = document.createElement("span");
    separator.textContent = "↛";
    separator.setAttribute("aria-hidden", "true");
    const remove = makeButton("×", "secondary remove", "Remove exclusion");
    remove.addEventListener("click", () => row.remove());
    row.append(giver, separator, recipient, remove);
    exclusionsList.append(row);
    const named = labelParticipants(readParticipants().filter(({ name }) => name));
    updateExclusionOptions(giver, named, pair[0] === null ? "" : String(pair[0]));
    updateExclusionOptions(recipient, named, pair[1] === null ? "" : String(pair[1]));
    return giver;
  }

  function showError(message) {
    $("form-error").textContent = message;
    $("form-error").hidden = false;
  }

  function clearError() {
    $("form-error").hidden = true;
    $("form-error").textContent = "";
  }

  function closeManualCopy() {
    $("manual-copy").hidden = true;
    $("manual-link").value = "";
  }

  async function copyLink(link, giver, button) {
    closeManualCopy();
    try {
      await navigator.clipboard.writeText(link);
      button.textContent = "Copied!";
      $("copy-status").textContent = `Link for ${giver} copied.`;
    } catch {
      $("manual-copy").hidden = false;
      $("manual-link").value = link;
      $("manual-link").focus();
      $("manual-link").select();
      $("copy-status").textContent = `Select and copy the link for ${giver}.`;
    }
  }

  function renderResults(configuration, assignments) {
    const people = labelParticipants(configuration.participants);
    const byId = new Map(people.map((person) => [person.id, person]));
    const links = $("link-list");
    links.replaceChildren();
    for (const giver of people) {
      const recipient = byId.get(assignments.get(giver.id));
      const url = new URL(window.location.href);
      url.search = "";
      url.hash = createToken(configuration.title, giver.label, recipient.label);
      const link = url.href;
      const row = document.createElement("li");
      row.className = "link-row";
      const name = document.createElement("span");
      name.textContent = giver.label;
      const button = makeButton("Copy link", "secondary", `Copy link for ${giver.label}`);
      button.addEventListener("click", () => copyLink(link, giver.label, button));
      row.append(name, button);
      links.append(row);
    }
    $("results-description").textContent = configuration.title
      ? `${configuration.title} · ${people.length} participants`
      : `${people.length} participants`;
    $("copy-status").textContent = "";
    closeManualCopy();
    activeConfiguration = configuration.seed ? configuration : null;
    $("export-config").hidden = !activeConfiguration;
    form.hidden = true;
    $("results").hidden = false;
    $("results-heading").focus();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();
    const button = $("generate-draw");
    if (button.disabled) return;
    try {
      const configuration = canonicalConfiguration($("draw-title").value.trim(),
        readParticipants().filter(({ name }) => name), readExclusions(), $("seed").value.trim());
      button.disabled = true;
      form.inert = true;
      button.textContent = "Drawing names…";
      const assignments = await generateAssignments(configuration);
      renderResults(configuration, assignments);
    } catch (error) {
      showError(error.message || "The draw failed. Please try again.");
    } finally {
      button.disabled = false;
      form.inert = false;
      button.textContent = "Generate Secret Santa →";
    }
  });

  $("add-participant").addEventListener("click", () => {
    addParticipant()?.focus();
    updateParticipants();
  });
  $("add-exclusion").addEventListener("click", () => addExclusion().focus());
  $("generate-seed").addEventListener("click", () => {
    $("seed").value = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  });
  $("edit-draw").addEventListener("click", () => {
    activeConfiguration = null;
    $("link-list").replaceChildren();
    closeManualCopy();
    $("results").hidden = true;
    form.hidden = false;
    $("draw-title").focus();
  });
  $("close-manual").addEventListener("click", closeManualCopy);
  $("export-config").addEventListener("click", () => {
    if (!activeConfiguration) return;
    const blob = new Blob([JSON.stringify(activeConfiguration, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "secret-santa-configuration.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("import-config").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error("The configuration file is too large.");
      let data;
      try {
        data = JSON.parse(await file.text());
      } catch {
        throw new Error("Choose a valid JSON configuration file.");
      }
      const configuration = importConfiguration(data);
      list.replaceChildren();
      exclusionsList.replaceChildren();
      nextId = 0;
      $("draw-title").value = configuration.title;
      $("seed").value = configuration.seed;
      for (const { name } of configuration.participants) addParticipant(name);
      for (const pair of configuration.exclusions) addExclusion(pair);
      $("exclusion-settings").open = configuration.exclusions.length > 0;
      updateParticipants();
      clearError();
    } catch (error) {
      showError(error.message);
    } finally {
      event.target.value = "";
    }
  });

  function hideAssignment() {
    $("recipient").textContent = "";
    $("opened").hidden = true;
    $("unopened").hidden = false;
  }

  function showScreen() {
    assignment = null;
    hideAssignment();
    $("reveal-title").textContent = "";
    $("greeting").textContent = "";
    $("organiser").hidden = true;
    $("participant").hidden = true;
    $("invalid").hidden = true;
    $("home-link").hidden = Boolean(location.hash);
    if (!location.hash) {
      $("organiser").hidden = false;
      return;
    }
    try {
      assignment = parseToken(location.hash);
      $("reveal-title").textContent = assignment.title || "Secret Santa";
      $("greeting").textContent = `Hi, ${assignment.giver}!`;
      $("participant").hidden = false;
    } catch {
      $("invalid").hidden = false;
    }
  }

  $("reveal-button").addEventListener("click", () => {
    if (!assignment) return;
    $("recipient").textContent = assignment.recipient;
    $("unopened").hidden = true;
    $("opened").hidden = false;
    $("recipient").focus();
  });
  $("hide-button").addEventListener("click", () => {
    hideAssignment();
    $("reveal-button").focus();
  });
  addParticipant();
  addParticipant();
  updateParticipants();
  showScreen();
  window.addEventListener("hashchange", showScreen);
}

if (typeof document !== "undefined") init();

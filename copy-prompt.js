"use strict";

for (const button of document.querySelectorAll("[data-copy-prompt]")) {
  button.addEventListener("click", async () => {
    const prompt = document.getElementById(button.dataset.copyPrompt);
    const status = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(prompt.value);
      status.textContent = "Copied.";
    } catch {
      prompt.focus();
      prompt.select();
      status.textContent = "Prompt selected. Use your device's Copy command.";
    }
  });
}

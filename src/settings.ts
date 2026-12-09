import { h } from "./dom";
import { store } from "./storage/store";

/** Renders the Settings view into `root`. */
export function renderSettings(root: HTMLElement): void {
  const s = store.settings();

  const baseUrl = h("input", {
    class: "input",
    type: "url",
    placeholder: "https://api.openai.com/v1",
    value: s.llm.baseUrl,
  });
  const apiKey = h("input", {
    class: "input",
    type: "password",
    placeholder: "sk-…",
    value: s.llm.apiKey,
  });
  const model = h("input", {
    class: "input",
    type: "text",
    placeholder: "gpt-4o-mini",
    value: s.llm.model,
  });

  const status = h("div", { class: "muted tiny" });
  const backupStatus = h("div", { class: "muted tiny" });

  const fileInput = h("input", {
    type: "file",
    accept: "application/json,.json",
    class: "visually-hidden",
    onChange: async (e) => {
      const input = e.currentTarget as HTMLInputElement;
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      const error = store.importData(text);
      if (error) {
        backupStatus.textContent = error;
        input.value = "";
        return;
      }
      location.reload();
    },
  });

  function exportBackup() {
    const blob = new Blob([store.exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mindforge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    backupStatus.textContent = "Backup downloaded.";
  }

  root.replaceChildren(
    h("h2", {}, "Settings"),
    h("section", { class: "settings-card" },
      h("h3", {}, "Optional LLM gap analysis (Blurt Pad)"),
      h("p", { class: "muted" },
        "Any OpenAI-compatible /chat/completions endpoint. Left empty, the Blurt Pad " +
        "falls back to fully local keyword analysis — no key required, nothing leaves the browser."),
      h("p", { class: "muted tiny" },
        "Gemini example: base URL https://generativelanguage.googleapis.com/v1beta/openai · " +
        "model gemini-3.5-flash-lite (use a model your key exposes)."),
      h("label", { class: "field-label" }, "Base URL"),
      baseUrl,
      h("label", { class: "field-label" }, "API key (stored locally)"),
      apiKey,
      h("label", { class: "field-label" }, "Model"),
      model,
      h("div", { class: "btn-row" },
        h("button", {
          class: "btn primary",
          onClick: () => {
            store.saveSettings({
              ...store.settings(),
              llm: {
                baseUrl: baseUrl.value.trim(),
                apiKey: apiKey.value.trim(),
                model: model.value.trim(),
              },
            });
            status.textContent = "Saved.";
          },
        }, "Save"),
        h("button", {
          class: "btn",
          onClick: () => {
            store.saveSettings({
              ...store.settings(),
              llm: { baseUrl: "", apiKey: "", model: "" },
            });
            location.reload();
          },
        }, "Clear settings")),
      status),
    h("section", { class: "settings-card" },
      h("h3", {}, "Preferences"),
      h("label", { class: "check-row" },
        h("input", {
          type: "checkbox",
          checked: s.sound,
          onChange: (e) => {
            store.saveSettings({
              ...store.settings(),
              sound: (e.currentTarget as HTMLInputElement).checked,
            });
          },
        }),
        h("span", {}, "Soft tone on correct / incorrect answers"))),
    h("section", { class: "settings-card" },
      h("h3", {}, "Backup"),
      h("p", { class: "muted" },
        "Everything is stored in this browser, so a backup is the only way to move your progress to another device or survive clearing site data. Importing a backup replaces your current progress. LLM settings and API keys are not included."),
      h("div", { class: "btn-row" },
        h("button", { class: "btn", onClick: exportBackup }, "Export backup"),
        h("button", { class: "btn", onClick: () => fileInput.click() }, "Import backup"),
        fileInput),
      backupStatus),
    h("section", { class: "settings-card danger" },
      h("h3", {}, "Data"),
      h("p", { class: "muted" }, "All MindForge data lives in this browser's localStorage."),
      h("button", {
        class: "btn bad",
        onClick: () => {
          if (!confirm("Delete ALL MindForge data (decks, scores, blurt history)?")) return;
          localStorage.clear();
          location.reload();
        },
      }, "Delete all data")),
  );
}

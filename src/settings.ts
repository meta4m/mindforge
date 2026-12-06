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

  root.replaceChildren(
    h("h2", {}, "Settings"),
    h("section", { class: "settings-card" },
      h("h3", {}, "Optional LLM gap analysis (Blurt Pad)"),
      h("p", { class: "muted" },
        "Any OpenAI-compatible /chat/completions endpoint. Left empty, the Blurt Pad " +
        "falls back to fully local keyword analysis — no key required, nothing leaves the browser."),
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
            store.saveSettings({ llm: { baseUrl: "", apiKey: "", model: "" } });
            location.reload();
          },
        }, "Clear settings")),
      status),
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

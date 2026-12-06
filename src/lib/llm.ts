import type { AppSettings } from "../types";

/**
 * Optional semantic gap analysis via any OpenAI-compatible
 * /chat/completions endpoint. Returns null when no key is configured
 * or the call fails — the app stays fully functional without it.
 */
export async function llmGapAnalysis(
  settings: AppSettings,
  source: string,
  blurt: string,
): Promise<string | null> {
  const { baseUrl, apiKey, model } = settings.llm;
  if (!baseUrl || !apiKey) return null;
  try {
    const res = await fetch(
      baseUrl.replace(/\/+$/, "") + "/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model || "gpt-4o-mini",
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content:
                "You are a study coach. Compare the student's free recall " +
                "(blurt) against the source text. Reply with two short " +
                "sections: 'Recalled well' and 'Missed or wrong concepts', " +
                "each as concise bullet points. Mention semantic gaps, not " +
                "just missing words.",
            },
            {
              role: "user",
              content: `SOURCE:\n${source}\n\nSTUDENT BLURT:\n${blurt}`,
            },
          ],
        }),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  }
}

export function llmConfigured(s: AppSettings): boolean {
  return s.llm.baseUrl.trim() !== "" && s.llm.apiKey.trim() !== "";
}

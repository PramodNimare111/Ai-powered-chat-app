import { ENV } from "../lib/env.js";

// Reply Suggestion Controller
// Uses the Groq API to generate 3 contextual reply suggestions
// based on the last messages in the conversation

const MAX_TRANSCRIPT_LENGTH = 4000;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// models are tried in order. allam-2-7b is fast and non-reasoning, so it is the
// primary choice; reasoning models (gpt-oss) can spend the entire token budget
// on hidden reasoning and return an empty content string.
const GROQ_MODELS = [
  ...new Set(
    [ENV.GROQ_MODEL, "allam-2-7b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"].filter(Boolean)
  ),
];

const SYSTEM_PROMPT =
  "You are a chat assistant. Based on the conversation transcript provided, suggest exactly 3 short, natural reply options for 'Me'. Keep each suggestion under 15 words. Return ONLY a JSON array of 3 strings, nothing else. Example: [\"Sure, sounds good!\", \"Can we do it tomorrow?\", \"I'll think about it.\"]";

// Groq usually returns pure JSON, but sometimes wraps it in markdown code fences
const parseSuggestions = (raw) => {
  if (typeof raw !== "string") return [];

  let text = raw.trim();
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) text = fenceMatch[1].trim();

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
    // some models wrap the array in an object like { "suggestions": [...] }
    if (parsed && typeof parsed === "object") {
      const list = parsed.suggestions ?? parsed.replies ?? parsed.options;
      if (Array.isArray(list)) return list;
    }
    return [];
  } catch {
    // fall back to extracting the first JSON array from surrounding prose
    const start = text.indexOf("[");
    const end = text.lastIndexOf("]");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1));
      } catch {
        return [];
      }
    }
    return [];
  }
};

export const getReplySuggestions = async (req, res) => {
  try {
    const { transcript } = req.body;

    if (!transcript || typeof transcript !== "string" || !transcript.trim()) {
      return res.status(400).json({ message: "Transcript is required" });
    }

    if (!ENV.GROQ_API_KEY) {
      console.log("GROQ_API_KEY is not configured");
      return res.status(503).json({ message: "AI service is not configured" });
    }

    // keep only the tail of very long transcripts to bound prompt size / cost
    const safeTranscript = transcript.slice(-MAX_TRANSCRIPT_LENGTH);

    let suggestions = [];

    for (const model of GROQ_MODELS) {
      try {
        const payload = {
          model,
          max_tokens: 600,
          temperature: 0.7,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: `Here is the conversation:\n\n${safeTranscript}\n\nSuggest 3 reply options for Me.`,
            },
          ],
        };

        // keep hidden reasoning short for gpt-oss models so content is actually emitted
        if (model.includes("gpt-oss")) {
          payload.reasoning_effort = "low";
          payload.max_tokens = 900;
        }

        const response = await fetch(GROQ_URL, {
          method: "POST",
          signal: AbortSignal.timeout(15000),
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${ENV.GROQ_API_KEY}`,
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          console.log(`Groq API error for model ${model} (status ${response.status}):`, errText.slice(0, 400));
          // don't bother trying other models if the API key or rate limit is the problem
          if (response.status === 401 || response.status === 429) break;
          continue;
        }

        const data = await response.json();
        const choice = data.choices?.[0];
        const rawText = choice?.message?.content || "[]";

        let parsed = parseSuggestions(rawText);
        if (!Array.isArray(parsed)) parsed = [];
        suggestions = parsed
          .filter((s) => typeof s === "string" && s.trim())
          .map((s) => s.trim())
          .slice(0, 3);

        if (suggestions.length > 0) break;
        console.log(
          `Groq model ${model} returned no usable suggestions (finish_reason=${choice?.finish_reason}, content_length=${rawText.length}), trying next model`
        );
      } catch (error) {
        console.log(`Groq request failed for model ${model}:`, error.message);
      }
    }

    if (suggestions.length === 0) {
      return res.status(502).json({ message: "AI suggestions are temporarily unavailable. Please try again." });
    }

    res.status(200).json({ suggestions });
  } catch (error) {
    console.log("Error in getReplySuggestions:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

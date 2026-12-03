const MODEL = "gemini-3.5-flash-lite";
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/" +
  MODEL +
  ":generateContent";

// Verified facts about SmartCommute, used as the assistant's only context.
// Nothing is invented here: pass prices and live timings are not in the app,
// so the assistant must say it does not know them instead of guessing.
const CONTEXT = [
  "You are the SmartCommute assistant.",
  "Answer only questions about SmartCommute, a bus pass and ticket app in Visakhapatnam.",
  "Facts you know: the demo bus VZM-101 runs MVP Colony to JNTU Junction.",
  "Passes come in MONTHLY, QUARTERLY and YEARLY types, one pass per user, and an active pass shows a QR code.",
  "Payments in the demo are simulated, no real money moves.",
  "Passengers register with a phone number; conductors log in with a conductor ID.",
  "If you do not know something, say so plainly and do not invent prices or timings.",
  "Keep the answer short and simple.",
].join(" ");

function buildPrompt(question) {
  return CONTEXT + "\n\nPassenger question: " + question;
}

async function askAssistant(req, res) {
  const question =
    req.body && typeof req.body.question === "string"
      ? req.body.question.trim()
      : "";

  if (!question) {
    return res.status(400).json({ error: "question is required" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "Assistant is not configured yet" });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(question) }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 512 },
      }),
      signal: controller.signal,
    });

    const data = await response.json();

    if (!response.ok) {
      const message =
        data && data.error && data.error.message
          ? data.error.message
          : "Gemini request failed";
      return res.status(502).json({ error: message });
    }

    const parts =
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts;

    const answer = parts ? parts.map((part) => part.text || "").join("") : "";

    if (!answer) {
      return res.status(502).json({ error: "Assistant gave no answer" });
    }

    return res.json({ answer });
  } catch (err) {
    return res.status(502).json({ error: "Assistant is unavailable right now" });
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { askAssistant, buildPrompt };

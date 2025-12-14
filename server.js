import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Health check (important)
app.get("/health", (req, res) => {
  res.json({ ok: true });
});

// Safety keywords (basic but effective)
const BLOCKED = [
  "race", "religion", "nationality", "politics",
  "trump", "biden", "war", "genocide",
  "gay", "lesbian", "trans", "disabled"
];

function looksUnsafe(text) {
  const t = text.toLowerCase();
  return BLOCKED.some(k => t.includes(k));
}

app.post("/api/generate-result", async (req, res) => {
  try {
    const { chosenTagsTop, category, decisivenessScore } = req.body;

    const payloadText = JSON.stringify(req.body);
    if (looksUnsafe(payloadText)) {
      return res.json({
        label: "Safety Timeout",
        roast: "Nice try. Let’s keep it playful.",
        cta: "Agree or disagree?"
      });
    }

    const prompt = `
You are generating a playful, non-offensive roast.
Rules:
- Entertainment only
- No hate
- No politics
- No protected classes
- Roast max 18 words
- Tone: funny, light, humiliating-but-safe

Data:
Category: ${category}
Top tags: ${chosenTagsTop.join(", ")}
Decisiveness: ${decisivenessScore}/100

Return STRICT JSON:
{
  "label": "...",
  "roast": "...",
  "cta": "Agree or disagree?"
}
`;

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: prompt,
      response_format: { type: "json_object" }
    });

    const json = JSON.parse(response.output_text);

    res.json({
      label: json.label,
      roast: json.roast,
      cta: json.cta
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      label: "Server Error",
      roast: "The vibes broke for a second.",
      cta: "Agree or disagree?"
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});

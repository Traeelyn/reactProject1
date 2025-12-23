import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { z } from "zod";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatOpenAI } from "@langchain/openai";
import { ChatAnthropic } from "@langchain/anthropic";

dotenv.config();

const app = express();
app.use(
  cors({
    origin: "http://localhost:5173", // adjust to match your frontend
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);
app.use(express.json());

// Schema for structured output - schema has both text & difficulty
const QuestionSchema = z.object({
  name: z.string(),
  questions: z
    .array(
      z.object({
        text: z.string(),
        difficulty: z.enum(["Easy", "Intermediate", "Advanced"]),
      })
    )
    .nonempty(),
});

// Select the AI Model
function getModel() {
  const provider = process.env.AI_PROVIDER;

  if (provider === "openai") {
    return new ChatOpenAI({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.7,
      apiKey: process.env.OPENAI_API_KEY, // ensure key is provided
    });
  }

  if (provider === "anthropic") {
    return new ChatAnthropic({
      model: process.env.ANTHROPIC_MODEL || "claude-3-haiku-20240307",
      temperature: 0.7,
      apiKey: process.env.ANTHROPIC_API_KEY, // ensure key is provided
    });
  }

  throw new Error(`Unsupported AI provider: ${provider}`);
}

const baseModel = getModel();

// Prompt template
const prompt = ChatPromptTemplate.fromTemplate(
  "Generate 8 interview questions about {topic}. " +
    "For each question, also assign a difficulty level (Easy, Intermediate, Advanced). " +
    "Return them in structured format."
);

// API Route
app.all("/api/question", async (req, res) => {
  try {
    // accept topic from query or body
    const topic = req.method === "GET" ? req.query.topic : req.body?.topic;

    if (!topic || typeof topic !== "string") {
      return res.status(400).json({ error: "Topic is required" });
    }

    // enforce structured output with schema
    const modelWithSchema = baseModel.withStructuredOutput(QuestionSchema, {
      name: "question",
      strict: true,
    });

    const chain = prompt.pipe(modelWithSchema);
    const response = await chain.invoke({ topic });
    console.log("Raw model response:", response);

    // Validate with zod
    const parsed = QuestionSchema.safeParse(response);

    if (!parsed.success) {
      console.error("Schema validation failed:", parsed.error.flatten());
      return res.status(502).json({
        error: "Model returned invalid schema",
        details: parsed.error.flatten(),
      });
    }

    res.json(parsed.data);
  } catch (err) {
    console.error("Error generating questions:", err);
    res.status(500).json({ error: "Failed to generate questions" });
  }
});

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () =>
  console.log(`✅ Server running on http://localhost:${PORT}`)
);

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";
import multer from "multer";
import fs from "fs";
import * as pdfParse from "pdf-parse";
import mammoth from "mammoth";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });

// In-memory session
const sessions = {};

// Text chat
app.post("/api/chat", async (req, res) => {
  const { sessionId, message } = req.body;
  if (!sessionId || !message) return res.status(400).json({ reply: "Missing session or message" });

  sessions[sessionId] = sessions[sessionId] || [];
  sessions[sessionId].push({ role: "user", content: message });

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: sessions[sessionId],
      }),
    });

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content || "No AI response";

    sessions[sessionId].push({ role: "assistant", content: reply });
    res.json({ reply });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ reply: "AI service unavailable" });
  }
});

app.post("/ask", (req, res) => {
  console.log("🔥 /ask HIT");
  console.log("Body:", req.body);

  res.json({ message: "Route working" });
});


// Resume upload
app.post("/api/upload-resume", upload.single("resume"), async (req, res) => {
  const { sessionId } = req.body;
  if (!req.file) return res.status(400).json({ reply: "No file uploaded" });

  sessions[sessionId] = sessions[sessionId] || [];

  try {
    let text = "";

if (req.file.mimetype === "application/pdf") {
  const dataBuffer = fs.readFileSync(req.file.path);
  const pdfData = await pdfParse(dataBuffer);

  text = pdfData.text;
} else if (
  req.file.mimetype ===
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
) {
  const docData = await mammoth.extractRawText({ path: req.file.path });
  text = docData.value;
} else {
  return res.status(400).json({ reply: "Unsupported file type" });
}

// 🔥 ADD THIS RIGHT HERE
text = text.replace(/\s+/g, " ").slice(0, 6000);

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content:
              "You are a professional resume assistant. Analyze the following resume and give: 1) Strengths 2) Weaknesses 3) Suggestions for a fresher applying to tech jobs.",
          },
          { role: "user", content: text },
        ],
      }),
    });

    const data = await response.json();
    console.log("RAW UPLOAD RESPONSE:", JSON.stringify(data, null, 2));

    const reply =
      data?.choices?.[0]?.message?.content || "AI could not analyze the resume";

    sessions[sessionId].push({ role: "assistant", content: reply });

    fs.unlinkSync(req.file.path);
    res.json({ reply });
  } catch (err) {
    console.error("Resume upload error:", err);
    res.status(500).json({ reply: "AI service unavailable" });
  }
});

app.listen(5000, () => {
  console.log("Backend running at http://localhost:5000");
});

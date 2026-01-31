import React, { useState, useRef, useEffect } from "react";
import "./index.css";

export default function App() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [stack, setStack] = useState([]);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  const chatRef = useRef(null);
  const sessionId = "resume-session";

  useEffect(() => {
    chatRef.current?.scrollTo(0, chatRef.current.scrollHeight);
  }, [messages]);

  const toggleTheme = () => setDarkMode((prev) => !prev);

  const askQuestion = async () => {
    if (!question.trim()) return;

    setStack((prev) => [...prev, question]);
    setMessages((prev) => [...prev, { type: "user", text: question }]);
    setLoading(true);

    try {
      const res = await fetch("http://localhost:5000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: question }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { type: "ai", text: data.reply }]);
    } catch {
      setMessages((prev) => [...prev, { type: "ai", text: "AI service unavailable" }]);
    }

    setQuestion("");
    setLoading(false);
  };

  const uploadResume = async () => {
    if (!file) return alert("Please select a PDF or DOCX file.");

    setMessages((prev) => [...prev, { type: "user", text: `Uploaded resume: ${file.name}` }]);
    setLoading(true);

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("sessionId", sessionId);

    try {
      const res = await fetch("http://localhost:5000/api/upload-resume", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { type: "ai", text: data.reply }]);
      setFile(null);
    } catch {
      setMessages((prev) => [...prev, { type: "ai", text: "AI service unavailable" }]);
    }

    setLoading(false);
  };

  return (
    <div className={darkMode ? "page dark" : "page light"}>
      <div className="theme-toggle">
        <button onClick={toggleTheme}>{darkMode ? "Light Mode" : "Dark Mode"}</button>
      </div>

      <div className="sidebar">
        <h2>Previous Questions</h2>
        {stack.map((q, i) => <div key={i} className="stack-item">{q}</div>)}
      </div>

      <div className="chat-area">
        <div className="header">
          <h1>Resume Bot</h1>
          <p>Smart AI guidance to crack your first job 🚀</p>
        </div>

        <div className="chat-box" ref={chatRef}>
          {messages.map((m, i) => (
            <div key={i} className={m.type === "user" ? "msg user" : "msg ai"}>
              {m.text}
            </div>
          ))}
          {loading && <div className="typing">AI is typing...</div>}
        </div>

        <div className="input-area">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && askQuestion()}
            placeholder="Ask about resumes..."
          />
          <button onClick={askQuestion}>Ask</button>
        </div>

        <div className="upload-area">
          <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} />
          <button onClick={uploadResume}>Upload Resume</button>
        </div>
      </div>
    </div>
  );
}

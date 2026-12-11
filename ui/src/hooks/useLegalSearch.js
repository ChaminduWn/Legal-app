import { useState } from "react";
import { getLegalAnswer, prepareQuestion, searchLegalSources } from "../api/chat.js";

export default function useLegalSearch(language = "en") {
  const [question, setQuestion] = useState("");
  const [asOf, setAsOf] = useState("");
  const [aiEnabled, setAiEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [sources, setSources] = useState([]);
  const [error, setError] = useState("");
  const [followups, setFollowups] = useState([]);
  const [answers, setAnswers] = useState({});

  async function answer(message, allowAi = aiEnabled) {
    const dateFilter = asOf ? { as_of: asOf } : {};
    const [answerResult, searchResult] = await Promise.all([
      getLegalAnswer({ message, language, use_ai: allowAi, ...dateFilter }),
      searchLegalSources({ query: message, limit: 6, ...dateFilter }),
    ]);
    setResult(answerResult);
    setSources(searchResult.sources || []);
  }

  async function submit(event, allowAi = aiEnabled) {
    event?.preventDefault();
    if (question.trim().length < 3) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const message = question.trim();
      const prepared = await prepareQuestion({ message, language, ...(asOf ? { as_of: asOf } : {}) });
      if (prepared.follow_up_questions?.length) { setFollowups(prepared.follow_up_questions); return; }
      await answer(message, allowAi);
    } catch (err) { setError(err.message || "Something went wrong."); }
    finally { setBusy(false); }
  }

  async function continueWith(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const context = followups.map(item => `${item.question} ${answers[item.question_id] || ""}`).join("; ");
      await answer(`${question}\n\nAdditional context: ${context}`);
      setFollowups([]);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  function reset() { setResult(null); setQuestion(""); setAsOf(""); setAiEnabled(false); setSources([]); setFollowups([]); setAnswers({}); setError(""); }
  return { question, setQuestion, asOf, setAsOf, aiEnabled, setAiEnabled, busy, result, sources, error, followups, answers, setAnswers, submit, continueWith, reset };
}

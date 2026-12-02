import { useEffect, useRef, useState } from "react";
import {
  conversationReply,
  startConversation,
  transcribeAudio,
} from "../api.js";
import { useRecorder } from "../hooks/useRecorder.js";
import { useSpeaker } from "../hooks/useSpeaker.js";
import MenuCard from "./MenuCard.jsx";

// Engine ids must match the backend. Kroko is the sherpa-onnx German model.
const ENGINES = [
  { id: "sherpa", label: "sherpa-onnx · Kroko" },
  { id: "vosk", label: "Vosk" },
];

// Click-to-use sentences for beginners.
const PHRASES = [
  "Ich möchte einen Kaffee, bitte.",
  "Haben Sie Tee?",
  "Was kostet das Brot?",
  "Ich nehme den Salat.",
  "Das war alles, danke. Was macht das?",
];

const MAX_SECONDS = 20; // an answer in a café is short

// Every chat bubble needs a unique id (React's `key`, and so we can update one later).
let nextId = 1;
const newId = () => nextId++;

export default function ConversationTab({ health }) {
  // The whole chat: [{ id, role: "waiter" | "guest", german, english }, ...]
  const [messages, setMessages] = useState([]);
  // What the app is busy doing: "idle" | "transcribing" | "thinking"
  const [phase, setPhase] = useState("idle");
  const [engine, setEngine] = useState("sherpa");
  const [showEnglish, setShowEnglish] = useState(true);
  const [reviewFirst, setReviewFirst] = useState(false);
  const [draft, setDraft] = useState(""); // the typed answer
  const [error, setError] = useState("");

  const recorder = useRecorder(); // microphone (src/hooks/useRecorder.js)
  const speaker = useSpeaker(); // voice (src/hooks/useSpeaker.js)
  const endRef = useRef(null); // an invisible marker at the bottom of the chat

  const started = messages.length > 0;
  const busy = phase !== "idle";

  // Keep the newest message in view: scroll the marker into sight after each change.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length, phase]);

  // Auto-stop long recordings (same idea as the Speak tab).
  useEffect(() => {
    if (recorder.isRecording && recorder.seconds >= MAX_SECONDS) handleStop();
  }, [recorder.seconds]); // eslint-disable-line react-hooks/exhaustive-deps

  // If /health says the chosen engine did not load, switch to one that did.
  useEffect(() => {
    if (isUnavailable(engine)) {
      const fallback = ENGINES.find((e) => !isUnavailable(e.id));
      if (fallback) setEngine(fallback.id);
    }
  }, [health]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Step 1: the waiter greets us ----------
  async function handleStart() {
    setError("");
    setPhase("thinking");
    try {
      const line = await startConversation();
      setMessages([{ id: newId(), role: "waiter", ...line }]);
      speaker.speak(line.german); // not awaited: it plays while we carry on
    } catch (err) {
      setError(err.message);
    } finally {
      setPhase("idle");
    }
  }

  function handleReset() {
    speaker.stop();
    setMessages([]);
    setDraft("");
    setError("");
  }

  // ---------- Steps 4 and 5: send the guest's German text, get the waiter's answer ----------
  async function sendGuestText(rawText) {
    const text = rawText.trim();
    if (!text) return;

    setError("");
    // The waiter must remember the chat, so we send everything said so far.
    const history = messages.map((m) => ({ role: m.role, text: m.german }));

    // Show the guest's bubble straight away; its English arrives with the answer.
    const guestId = newId();
    setMessages((prev) => [...prev, { id: guestId, role: "guest", german: text, english: "" }]);
    setPhase("thinking");

    try {
      const data = await conversationReply(text, history);
      setMessages((prev) => [
        // fill in the English of the guest bubble we added above...
        ...prev.map((m) => (m.id === guestId ? { ...m, english: data.guest.english } : m)),
        // ...then add the waiter's answer
        { id: newId(), role: "waiter", ...data.waiter },
      ]);
      speaker.speak(data.waiter.german);
    } catch (err) {
      // Failed: take the bubble back and put the text in the box so the user can retry.
      setMessages((prev) => prev.filter((m) => m.id !== guestId));
      setDraft(text);
      setError(err.message);
    } finally {
      setPhase("idle");
    }
  }

  // ---------- Steps 2 and 3: record the guest's voice and turn it into text ----------
  async function handleRecord() {
    speaker.stop(); // be quiet, or the microphone would hear the waiter
    setError("");
    await recorder.start();
  }

  async function handleStop() {
    const blob = await recorder.stop();
    if (!blob || blob.size === 0) {
      setError("Nothing was recorded. Please try again.");
      return;
    }

    setPhase("transcribing");
    try {
      const text = await transcribeAudio(blob, engine);
      if (!text) {
        setError("No speech was recognised. Speak clearly, close to the microphone.");
        setPhase("idle");
      } else if (reviewFirst) {
        setDraft(text); // let the user fix it first, then press Send
        setPhase("idle");
      } else {
        await sendGuestText(text);
      }
    } catch (err) {
      setError(err.message);
      setPhase("idle");
    }
  }

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser reloading the page
    const text = draft;
    setDraft("");
    sendGuestText(text);
  }

  function isUnavailable(id) {
    return health !== null && health[id] === false;
  }

  // Click on a bubble's ▶ : play it, or stop it if it is the one playing.
  function toggleBubbleSound(text) {
    if (speaker.status !== "idle" && speaker.current === text) speaker.stop();
    else speaker.speak(text);
  }

  // The line under the controls
  const statusText = recorder.isRecording
    ? `Recording… ${recorder.seconds}s (max ${MAX_SECONDS}s). Press ■ when you are done.`
    : phase === "transcribing"
    ? "Listening to your recording…"
    : phase === "thinking"
    ? "The waiter is thinking…"
    : started
    ? "Your turn: press ● and answer in German."
    : "";

  // ---------- Screen 1: before the conversation starts ----------
  if (!started) {
    return (
      <section>
        <h2>Café</h2>
        <p className="lead">
          Practise ordering in a German café. The waiter speaks to you, you answer out loud, and
          the conversation goes back and forth. Use the menu below.
        </p>

        {health && health.llm === false && (
          <p className="error">
            The waiter AI is not answering. Check that the LLM device is on and the server script
            is running (see the Café part of the tutorial).
          </p>
        )}

        <MenuCard />

        <div className="actions">
          <button className="btn primary" onClick={handleStart} disabled={busy}>
            {busy ? "Starting…" : "Start conversation"}
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </section>
    );
  }

  // ---------- Screen 2: the conversation ----------
  return (
    <section>
      <div className="chat-header">
        <h2>Café</h2>
        <div className="chat-tools">
          <label className="toggle">
            <input
              type="checkbox"
              checked={showEnglish}
              onChange={(e) => setShowEnglish(e.target.checked)}
            />
            Show English
          </label>
          <button className="btn" onClick={handleReset}>
            New conversation
          </button>
        </div>
      </div>

      {/* Folded during the chat so the conversation gets the space; click to open */}
      <MenuCard startOpen={false} />

      {/* aria-live: screen readers announce new bubbles */}
      <div className="chat" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`bubble ${m.role}`}>
            <span className="bubble-who">{m.role === "waiter" ? "Kellner" : "You"}</span>
            <p className="bubble-de" lang="de">
              {m.german}
            </p>
            {showEnglish && <p className="bubble-en">{m.english || "…"}</p>}
            <button
              className="replay"
              onClick={() => toggleBubbleSound(m.german)}
              aria-label={m.role === "waiter" ? "Play the waiter's sentence" : "Hear your sentence said correctly"}
            >
              {speaker.status !== "idle" && speaker.current === m.german ? "■" : "▶"}
            </button>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {speaker.error && <p className="error">{speaker.error}</p>}
      {(recorder.error || error) && <p className="error">{recorder.error || error}</p>}

      <div className="controls">
        {!recorder.isRecording ? (
          <button
            className="mic small"
            onClick={handleRecord}
            disabled={busy}
            aria-label="Start recording your answer"
          >
            ●
          </button>
        ) : (
          <button className="mic small recording" onClick={handleStop} aria-label="Stop recording">
            ■
          </button>
        )}
        <p className="recorder-status" aria-live="polite">
          {busy && <span className="spinner" aria-hidden="true" />}
          {statusText}
        </p>
      </div>

      <div className="actions">
        <label className="inline-field">
          <span className="label">Speech engine</span>
          <select
            className="select"
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
            disabled={recorder.isRecording || busy}
          >
            {ENGINES.map((e) => (
              <option key={e.id} value={e.id} disabled={isUnavailable(e.id)}>
                {e.label}
                {isUnavailable(e.id) ? " (not loaded)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={reviewFirst}
            onChange={(e) => setReviewFirst(e.target.checked)}
          />
          Let me check my words before sending
        </label>
      </div>

      {/* Typing instead of speaking: handy for testing and for noisy places */}
      <form className="type-row" onSubmit={handleSubmit}>
        <input
          className="textinput"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="…or type your answer in German"
          maxLength={500}
          lang="de"
          disabled={busy || recorder.isRecording}
          aria-label="Type your answer in German"
        />
        <button className="btn primary" type="submit" disabled={!draft.trim() || busy}>
          Send
        </button>
      </form>

      <div className="examples">
        <span className="hint">Try:</span>
        {PHRASES.map((phrase) => (
          <button key={phrase} className="chip-button" onClick={() => setDraft(phrase)} disabled={busy}>
            {phrase}
          </button>
        ))}
      </div>
    </section>
  );
}
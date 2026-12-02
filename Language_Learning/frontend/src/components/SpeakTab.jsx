// src/components/SpeakTab.jsx
// Feature 3: pronunciation practice.
// Record yourself speaking German -> backend transcribes it (Vosk or sherpa-onnx)
// and translates it -> you can compare with the correct pronunciation.
//
// Props:
//   health - the /health object, used to grey out engines that failed to load

import { useEffect, useState } from "react";
import { practiceSpeaking } from "../api.js";
import { useRecorder } from "../hooks/useRecorder.js";
import GermanCard from "./GermanCard.jsx";

// `id` must match the backend's engine names (and the /health keys).
const ENGINES = [
  { id: "vosk", label: "Vosk (light and fast)" },
  { id: "sherpa", label: "sherpa-onnx (modern)" },
];

const MAX_SECONDS = 30; // stop automatically so recordings stay small

export default function SpeakTab({ health }) {
  const [engine, setEngine] = useState("vosk"); // Vosk is the default, like the backend
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // { german, english, id }
  const [myAudioUrl, setMyAudioUrl] = useState(""); // playback of the user's own voice

  // Our custom hook from src/hooks/useRecorder.js
  const recorder = useRecorder();

  // Free the playback URL when it is replaced or the tab closes.
  useEffect(() => {
    return () => {
      if (myAudioUrl) URL.revokeObjectURL(myAudioUrl);
    };
  }, [myAudioUrl]);

  async function handleStop() {
    const blob = await recorder.stop();
    if (!blob || blob.size === 0) {
      setError("Nothing was recorded. Please try again.");
      return;
    }

    setMyAudioUrl(URL.createObjectURL(blob));
    setProcessing(true);
    setError("");
    try {
      const data = await practiceSpeaking(blob, engine);
      if (!data.german) {
        setResult(null);
        setError("No speech was recognised. Speak clearly, close to the microphone.");
      } else {
        setResult({ ...data, id: Date.now() });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  }

  async function handleStart() {
    setResult(null);
    setError("");
    setMyAudioUrl("");
    await recorder.start();
  }

  // Auto-stop: this effect re-runs whenever `recorder.seconds` changes.
  useEffect(() => {
    if (recorder.isRecording && recorder.seconds >= MAX_SECONDS) {
      handleStop();
    }
  }, [recorder.seconds]); // eslint-disable-line react-hooks/exhaustive-deps

  // An engine is unavailable only if /health told us it failed to load.
  function isUnavailable(id) {
    return health !== null && health[id] === false;
  }

  return (
    <section>
      <h2>Speak</h2>
      <p className="lead">
        Press the microphone, say something in German, then press stop. We will write down what
        we heard so you can check your pronunciation.
      </p>

      <div className="actions">
        <label className="inline-field">
          <span className="label">Speech engine</span>
          <select
            className="select"
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
            disabled={recorder.isRecording || processing}
          >
            {ENGINES.map((e) => (
              <option key={e.id} value={e.id} disabled={isUnavailable(e.id)}>
                {e.label}
                {isUnavailable(e.id) ? " (not loaded)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="recorder">
        {!recorder.isRecording ? (
          <button className="mic" onClick={handleStart} disabled={processing} aria-label="Start recording">
            ●
          </button>
        ) : (
          <button className="mic recording" onClick={handleStop} aria-label="Stop recording">
            ■
          </button>
        )}
        <p className="recorder-status" aria-live="polite">
          {recorder.isRecording
            ? `Recording… ${recorder.seconds}s (max ${MAX_SECONDS}s)`
            : processing
            ? "Listening to your recording…"
            : "Press the circle to start"}
        </p>
      </div>

      {/* Errors from the microphone OR from the backend */}
      {(recorder.error || error) && <p className="error">{recorder.error || error}</p>}

      {myAudioUrl && (
        <div className="my-audio">
          <span className="label">Your recording</span>
          {/* The browser's own audio player, with controls */}
          <audio controls src={myAudioUrl} />
        </div>
      )}

      {result && (
        <>
          <p className="hint">
            Heard with <strong>{result.engine}</strong>. Fix any mistakes, then press Listen to hear
            it said correctly.
          </p>
          <GermanCard key={result.id} initialGerman={result.german} initialEnglish={result.english} />
        </>
      )}
    </section>
  );
}
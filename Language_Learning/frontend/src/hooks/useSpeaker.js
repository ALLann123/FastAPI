import { useEffect, useRef, useState } from "react";
import { textToSpeech } from "../api.js";

export function useSpeaker() {
  const [status, setStatus] = useState("idle");
  const [current, setCurrent] = useState("");
  const [error, setError] = useState("");

  // Refs: things we must remember but that should not redraw the screen.
  const audioRef = useRef(null); // the Audio player
  const urlRef = useRef(""); // the temporary blob URL
  const callRef = useRef(0); // numbers each request so old ones can be ignored

  // Pause the sound and free its memory (no state changes here).
  function release() {
    audioRef.current?.pause();
    audioRef.current = null;
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = "";
    }
  }

  function stop() {
    callRef.current += 1; // any request still in flight is now out of date
    release();
    setStatus("idle");
    setCurrent("");
  }

  // When the component using this hook disappears, stop talking.
  useEffect(() => release, []);

  async function speak(text) {
    release();
    const callId = ++callRef.current; // "this is request number N"
    setError("");
    setCurrent(text);
    setStatus("loading");
    try {
      const wavBlob = await textToSpeech(text);
      // If the user pressed stop or started another sentence meanwhile, give up quietly.
      if (callId !== callRef.current) return;

      const url = URL.createObjectURL(wavBlob);
      urlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        if (callId === callRef.current) stop();
      };
      await audio.play();
      if (callId === callRef.current) setStatus("playing");
    } catch (err) {
      if (callId !== callRef.current) return;
      // NotAllowedError = the browser refused to autoplay sound
      setError(
        err.name === "NotAllowedError"
          ? "Your browser blocked automatic sound. Press ▶ to hear it."
          : err.message
      );
      release();
      setStatus("idle");
      setCurrent("");
    }
  }

  return { status, current, error, speak, stop };
}
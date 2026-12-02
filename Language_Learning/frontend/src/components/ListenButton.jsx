import { useSpeaker } from "../hooks/useSpeaker.js";

export default function ListenButton({ text, label = "Listen" }) {
  const speaker = useSpeaker();

  // Clicking while it is playing acts as a "stop" button.
  function handleClick() {
    if (speaker.status === "idle") speaker.speak(text);
    else speaker.stop();
  }

  // Pick the button text from the current status.
  const buttonText =
    speaker.status === "loading"
      ? "Preparing…"
      : speaker.status === "playing"
      ? "Stop"
      : `▶ ${label}`;

  return (
    <div className="listen">
      <button
        className="btn primary"
        onClick={handleClick}
        // Disabled when there is no text, or while waiting for the server.
        disabled={!text.trim() || speaker.status === "loading"}
      >
        {buttonText}
      </button>
      {speaker.error && <p className="error">{speaker.error}</p>}
    </div>
  );
}
// src/App.jsx
// The root component: header, backend status, tab bar, and the active tab.

import { useEffect, useState } from "react";
import { getHealth } from "./api.js";
import StatusBar from "./components/StatusBar.jsx";
import TextTab from "./components/TextTab.jsx";
import ImageTab from "./components/ImageTab.jsx";
import SpeakTab from "./components/SpeakTab.jsx";
import ConversationTab from "./components/ConversationTab.jsx";

// Describing the tabs as DATA lets us build the buttons with one loop (.map)
// instead of copy-pasting one button per tab.
const TABS = [
  { id: "text", label: "Type & Listen", icon: "✎" },
  { id: "image", label: "Read an Image", icon: "▣" },
  { id: "speak", label: "Speak", icon: "●" },
  { id: "cafe", label: "Café", icon: "☕" },
];

export default function App() {
  // `useState` returns [currentValue, functionToChangeIt].
  // When we call the function, React re-renders the component with the new value.
  const [activeTab, setActiveTab] = useState("text");
  const [health, setHealth] = useState(null); // null = not checked yet
  const [healthError, setHealthError] = useState("");

  // Ask the backend which features are ready.
  async function refreshHealth() {
    try {
      setHealth(await getHealth());
      setHealthError("");
    } catch (err) {
      setHealth(null);
      setHealthError(err.message);
    }
  }

  // Run refreshHealth once, when the page first loads ([] = "only on mount").
  useEffect(() => {
    refreshHealth();
  }, []);

  return (
    <div className="app">
      <header className="header">
        <div className="flag-stripe" aria-hidden="true" />
        <h1>
          Deutsch <span>Lab</span>
        </h1>
        <p className="subtitle">Type it, snap it, or say it. Hear it said properly.</p>
      </header>

      <StatusBar health={health} error={healthError} onRefresh={refreshHealth} />

      {/* role="tablist" / "tab" help screen readers understand this is a tab bar */}
      <nav className="tabs" role="tablist" aria-label="Features">
        {TABS.map((tab) => (
          <button
            key={tab.id} // React needs a unique key for items made in a loop
            role="tab"
            aria-selected={activeTab === tab.id}
            className={activeTab === tab.id ? "tab active" : "tab"}
            onClick={() => setActiveTab(tab.id)}
          >
            <span aria-hidden="true">{tab.icon}</span> {tab.label}
          </button>
        ))}
      </nav>

      <main className="panel" role="tabpanel">
        {/* Only the active tab is drawn. `&&` means "draw this if the left side is true". */}
        {activeTab === "text" && <TextTab />}
        {activeTab === "image" && <ImageTab />}
        {activeTab === "speak" && <SpeakTab health={health} />}
        {activeTab === "cafe" && <ConversationTab health={health} />}
      </main>

      <footer className="footer">Runs on your own network · Piper · Argos · Tesseract · Vosk · sherpa-onnx · Ollama</footer>
    </div>
  );
}
import React from "react";
import {createRoot} from "react-dom/client"
import App from "./App.jsx";
import "./styles.css"; //our dark theme


createRoot(document.getElementById("root")).render(
  //StrickMode adds extra development-time checks(it may run effects twice
  // while developing; that is normal and does not happen in a real build)
  <React.StrictMode>
    <App/>
  </React.StrictMode>
)
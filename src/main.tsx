// src/main.tsx
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// ---------------------------------------------------------------
// Silence React-Router v7 future-flag warnings (dev only)
// ---------------------------------------------------------------
if (import.meta.env.DEV) {
  // @ts-ignore – internal future-flag map
  window.__REACT_ROUTER_FUTURE__ = {
    v7_startTransition: true,
    v7_relativeSplatPath: true,
  };
}

// ---------------------------------------------------------------
// Render the app
// ---------------------------------------------------------------
createRoot(document.getElementById("root")!).render(<App />);
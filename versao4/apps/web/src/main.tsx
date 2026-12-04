import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryProvider } from "./app/providers/query-provider";
import { AuthProvider } from "./features/auth/auth-provider";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode><QueryProvider><AuthProvider><BrowserRouter><App /></BrowserRouter></AuthProvider></QueryProvider></StrictMode>,
);

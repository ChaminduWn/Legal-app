import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { RouteView } from "./routes.jsx";
import { LanguageProvider } from "./hooks/useLanguage.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(<BrowserRouter><LanguageProvider><RouteView/></LanguageProvider></BrowserRouter>);

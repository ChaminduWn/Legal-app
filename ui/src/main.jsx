import React from "react";
import { createRoot } from "react-dom/client";
import { RouteView } from "./routes.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(<RouteView/>);

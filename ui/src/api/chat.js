import { post, postJson } from "./client.js";

export const prepareQuestion = payload => postJson("/api/prepare", payload);
export const getLegalAnswer = payload => postJson("/api/chat", payload);
export const searchLegalSources = payload => postJson("/api/search", payload);
export const runSearchEvaluation = () => post("/api/evaluations/run");

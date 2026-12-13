import { getJson, post, postJson } from "./client.js";

export const registerAccount = details => postJson("/api/auth/register", details);
export const signIn = (details, administrator = false) => postJson(administrator ? "/api/auth/admin-login" : "/api/auth/login", details);
export const getCurrentAccount = () => getJson("/api/auth/me");
export const getSession = () => getJson("/api/auth/session");
export const signOut = () => post("/api/auth/logout");

import { useEffect, useState } from "react";

const KEY = "neethi-bookmarks";
export function readBookmarks() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } }
export function saveBookmarks(items) { localStorage.setItem(KEY, JSON.stringify(items)); window.dispatchEvent(new Event("neethi:bookmarks-updated")); }
export function toggleBookmark(item) { const items = readBookmarks(); const exists = items.some(x => x.id === item.id); saveBookmarks(exists ? items.filter(x => x.id !== item.id) : [item, ...items]); return !exists; }
export default function useBookmarks() { const [items, setItems] = useState(readBookmarks); useEffect(() => { const load = () => setItems(readBookmarks()); window.addEventListener("neethi:bookmarks-updated", load); return () => window.removeEventListener("neethi:bookmarks-updated", load); }, []); return items; }

import { useState } from "react";
import { readBookmarks, toggleBookmark } from "../../hooks/useBookmarks.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { postJson, deleteJson } from "../../api/client.js";

export default function BookmarkButton({ item, className = "" }) { const { t } = useLanguage(); const [saved, setSaved] = useState(() => readBookmarks().some(x => x.id === item.id)); async function change() { try { if (saved) await deleteJson(`/api/auth/bookmarks/${encodeURIComponent(item.id)}`); else await postJson("/api/auth/bookmarks", item); setSaved(!saved); toggleBookmark(item); } catch { setSaved(toggleBookmark(item)); } } return <button type="button" className={`rounded-lg border px-3 py-2 text-sm font-semibold ${saved ? "border-blue-700 bg-blue-50 text-blue-800" : "border-slate-300 bg-white text-slate-700"} ${className}`} onClick={change} aria-pressed={saved}>{saved ? "★" : "☆"} {saved ? t("Saved", "සුරැකි") : t("Bookmark", "පිටු සලකුණ")}</button>; }

import { useEffect, useRef, useState } from "react";

const EVENT_NAME = "neethi-toast";

export function showToast(message, type = "success") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { message: String(message), type } }));
}

export default function ToastHost() {
  const [toast, setToast] = useState(null);
  const timeout = useRef(null);

  useEffect(() => {
    function receive(event) {
      window.clearTimeout(timeout.current);
      setToast(event.detail);
      timeout.current = window.setTimeout(() => setToast(null), 4500);
    }
    window.addEventListener(EVENT_NAME, receive);
    return () => {
      window.removeEventListener(EVENT_NAME, receive);
      window.clearTimeout(timeout.current);
    };
  }, []);

  if (!toast) return null;
  const isError = toast.type === "error";
  return <div role={isError ? "alert" : "status"} aria-live={isError ? "assertive" : "polite"} className={`fixed bottom-5 right-5 z-[100] flex max-w-md items-start gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl ${isError ? "bg-red-800" : "bg-slate-950"}`}>
    <span aria-hidden="true" className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs ${isError ? "bg-white/15" : "bg-emerald-500/30"}`}>{isError ? "!" : "✓"}</span>
    <span>{toast.message}</span>
    <button type="button" className="ml-2 rounded px-1 text-white/70 hover:text-white" aria-label="Dismiss notification" onClick={() => setToast(null)}>×</button>
  </div>;
}

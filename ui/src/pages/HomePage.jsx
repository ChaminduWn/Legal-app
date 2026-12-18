import { useEffect, useRef, useState } from "react";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import { getJson } from "../api/client.js";
import QuestionForm from "../components/search/QuestionForm.jsx";
import FollowUpForm from "../components/search/FollowUpForm.jsx";
import ResultBrief from "../components/search/ResultBrief.jsx";
import useLegalSearch from "../hooks/useLegalSearch.js";
import useLanguage from "../hooks/useLanguage.jsx";

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

const STEPS = [
  ["Describe it", "Tell us what happened in plain words. No legal terms needed."],
  ["We check the sources", "Neethi searches reviewed Sri Lankan Acts, regulations and judgments."],
  ["Read a cited brief", "You get a summary, the sections involved, and practical next steps."],
];

const STEPS_SI = [
  ["විස්තර කරන්න", "සිදු වූ දේ සරල වචනවලින් කියන්න. නීතිමය වචන අවශ්‍ය නැත."],
  ["අපි මූලාශ්‍ර පරීක්ෂා කරමු", "සමාලෝචනය කළ ශ්‍රී ලංකා පනත්, රෙගුලාසි සහ තීන්දු නීති සොයයි."],
  ["මූලාශ්‍ර සහිත සාරාංශය කියවන්න", "සාරාංශය, අදාළ වගන්ති සහ ප්‍රායෝගික ඊළඟ පියවර ඔබට ලැබේ."],
];

const STEP_EXAMPLES = [
  ["“My landlord kept my deposit and will not answer my calls.”", "“මගේ ගෙහිමියා තැන්පතුව තබාගෙන ඇමතුම්වලට පිළිතුරු දෙන්නේ නැහැ.”"],
  ["Searching Acts, regulations and judgments for matching sections.", "ගැලපෙන වගන්ති සඳහා පනත්, රෙගුලාසි සහ තීන්දු සොයමින්."],
  ["A summary, the section to read, the page to check, and what to do next.", "සාරාංශය, කියවිය යුතු වගන්තිය, පරීක්ෂා කළ යුතු පිටුව සහ ඊළඟ පියවර."],
];

const SITUATIONS = [
  {
    en: "Tenant & landlord", si: "කුලී නිවාස",
    q_en: "My landlord is refusing to return my deposit after I moved out.",
    q_si: "මම ගෙදරින් ඉවත් වූ පසු ගෙහිමියා මගේ තැන්පතුව ආපසු දෙන්නේ නැහැ.",
  },
  {
    en: "Employment", si: "රැකියා",
    q_en: "My employer ended my job without notice or any payment.",
    q_si: "මගේ සේවාදායකයා දැනුම්දීමක් හෝ ගෙවීමක් නොමැතිව මාව රැකියාවෙන් නෙරපා හැරියා.",
  },
  {
    en: "Family", si: "පවුල්",
    q_en: "How do I apply for maintenance for my child?",
    q_si: "මගේ දරුවා සඳහා ජීවිකා දීමනාවක් ඉල්ලන්නේ කෙසේද?",
  },
  {
    en: "Road accident", si: "මාර්ග අනතුරු",
    q_en: "A vehicle hit my car and the driver left without giving details.",
    q_si: "වාහනයක් මගේ රථයට ගැසූ අතර රියදුරු විස්තර නොදී පිටත්ව ගියා.",
  },
  {
    en: "Land & property", si: "ඉඩම් හා දේපළ",
    q_en: "A neighbour is building on part of my land. What can I do?",
    q_si: "අසල්වැසියෙක් මගේ ඉඩමේ කොටසක ඉදිකිරීම් කරනවා. මට කළ හැක්කේ කුමක්ද?",
  },
  {
    en: "Police & arrest", si: "පොලිසිය හා අත්අඩංගුව",
    q_en: "What are my rights if the police arrest me?",
    q_si: "පොලිසිය මාව අත්අඩංගුවට ගත්තොත් මගේ අයිතිවාසිකම් මොනවාද?",
  },
  {
    en: "Consumer", si: "පාරිභෝගික",
    q_en: "A shop refused to refund or replace a faulty product.",
    q_si: "දෝෂ සහිත භාණ්ඩයක් මුදල් ආපසු දීමට හෝ මාරු කිරීමට සාප්පුව ප්‍රතික්ෂේප කළා.",
  },
];

const TYPE_PROMPTS = {
  en: [
    "My landlord won't return my deposit…",
    "I was dismissed from work without notice…",
    "Someone is using my land without permission…",
    "A shop won't refund a faulty phone…",
  ],
  si: [
    "ගෙහිමියා මගේ තැන්පතුව ආපසු දෙන්නේ නැහැ…",
    "දැනුම්දීමකින් තොරව මාව රැකියාවෙන් අස් කළා…",
    "කවුරුහරි අවසරයක් නැතිව මගේ ඉඩම පාවිච්චි කරනවා…",
    "දෝෂ සහිත දුරකථනයට මුදල් ආපසු දෙන්නේ නැහැ…",
  ],
};

const THINKING = [
  ["Reading your situation…", "ඔබේ තත්ත්වය කියවමින්…"],
  ["Searching Acts and judgments…", "පනත් සහ තීන්දු සොයමින්…"],
  ["Checking the sections…", "වගන්ති පරීක්ෂා කරමින්…"],
  ["Preparing your cited brief…", "ඔබේ මූලාශ්‍ර සහිත සාරාංශය සකසමින්…"],
];

// Fallback only uses a figure that is true for this database. Add a "stats"
// array to the site-content JSON to override: [{ value, en, si }]
const DEFAULT_STATS = [
  { value: 13752, en: "passages searchable", si: "සොයා ගත හැකි කොටස්" },
  { value: 2, en: "languages", si: "භාෂා" },
  { value: 3, en: "steps to a cited brief", si: "මූලාශ්‍ර සහිත සාරාංශයට පියවර" },
];

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// True once the element has scrolled into view (fires once).
function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reducedMotion() || typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setSeen(true); io.disconnect(); }
    }, { threshold });
    io.observe(node);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen];
}

function Reveal({ children, className = "", delay = 0 }) {
  const [ref, seen] = useInView(0.15);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: seen ? `${delay}ms` : "0ms" }}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none ${seen ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"} ${className}`}
    >
      {children}
    </div>
  );
}

function CountUp({ value, duration = 1400 }) {
  const [ref, seen] = useInView(0.4);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (reducedMotion()) { setN(value); return; }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, value, duration]);
  return <span ref={ref}>{n.toLocaleString()}</span>;
}

/* ------------------------------------------------------------------ */
/* Situation chips                                                     */
/* ------------------------------------------------------------------ */

function SituationChips({ onPick, language, t }) {
  return (
    <div className="mb-5">
      <p className="mb-2 text-sm font-medium text-slate-600">{t("Not sure how to start? Pick a situation.", "ආරම්භ කරන්නේ කෙසේදැයි සැක ද? තත්ත්වයක් තෝරන්න.")}</p>
      <div className="flex flex-wrap gap-2">
        {SITUATIONS.map((s) => (
          <button
            key={s.en}
            type="button"
            onClick={() => onPick(language === "si" ? s.q_si : s.q_en)}
            className="rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:bg-blue-50 hover:text-blue-800 hover:ring-blue-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            {t(s.en, s.si)}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Typewriter example line (click to use it)                           */
/* ------------------------------------------------------------------ */

function TypewriterExample({ language, active, onUse, t }) {
  const prompts = TYPE_PROMPTS[language] || TYPE_PROMPTS.en;
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { setI(0); setText(""); setDeleting(false); }, [language]);

  useEffect(() => {
    if (!active) return;
    const full = prompts[i % prompts.length];
    if (reducedMotion()) { setText(full); const id = setTimeout(() => setI((v) => v + 1), 3500); return () => clearTimeout(id); }
    let delay = deleting ? 22 : 45;
    if (!deleting && text === full) delay = 1800;
    if (deleting && text === "") delay = 350;
    const id = setTimeout(() => {
      if (!deleting && text === full) setDeleting(true);
      else if (deleting && text === "") { setDeleting(false); setI((v) => v + 1); }
      else setText(deleting ? full.slice(0, text.length - 1) : full.slice(0, text.length + 1));
    }, delay);
    return () => clearTimeout(id);
  }, [text, deleting, i, active, prompts]);

  if (!active) return null;
  return (
    <button
      type="button"
      onClick={() => onUse(prompts[i % prompts.length])}
      className="mt-3 flex min-h-[1.75rem] w-full items-center gap-2 text-left text-sm text-slate-500 transition hover:text-blue-800"
      aria-label={t("Use this example", "මෙම උදාහරණය භාවිතා කරන්න")}
    >
      <span className="shrink-0 font-medium text-slate-600">{t("Try:", "උත්සාහ කරන්න:")}</span>
      <span className="truncate">
        {text}
        <span className="ml-0.5 inline-block h-4 w-px animate-pulse bg-blue-700 align-middle motion-reduce:animate-none" aria-hidden="true" />
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Thinking state while the search runs                                */
/* ------------------------------------------------------------------ */

function ThinkingSteps({ busy, t }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!busy) { setStep(0); return; }
    const id = setInterval(() => setStep((s) => Math.min(s + 1, THINKING.length - 1)), 1500);
    return () => clearInterval(id);
  }, [busy]);
  if (!busy) return null;
  return (
    <div role="status" aria-live="polite" className="mt-4 rounded-md border border-blue-100 bg-blue-50/60 p-4">
      <ul className="space-y-2">
        {THINKING.map(([en, si], idx) => {
          const done = idx < step;
          const current = idx === step;
          return (
            <li key={en} className={`flex items-center gap-3 text-sm transition-opacity duration-500 ${idx > step ? "opacity-30" : "opacity-100"}`}>
              <span className="grid h-5 w-5 shrink-0 place-items-center">
                {done ? (
                  <svg className="h-4 w-4 text-blue-700" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
                ) : current ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-700 motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-300" aria-hidden="true" />
                )}
              </span>
              <span className={current ? "font-medium text-blue-900" : "text-slate-600"}>{t(en, si)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stats strip                                                         */
/* ------------------------------------------------------------------ */

function StatsStrip({ stats, language }) {
  return (
    <section className="border-b border-slate-200 bg-[#151b54] text-white" aria-label="Neethi at a glance">
      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-8 sm:grid-cols-3">
        {stats.map((s, idx) => (
          <Reveal key={idx} delay={idx * 120}>
            <p className="font-serif text-4xl font-bold tracking-tight"><CountUp value={s.value} /></p>
            <p className="mt-1 text-sm text-blue-100/80">{language === "si" ? s.si : s.en}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Interactive how-it-works                                            */
/* ------------------------------------------------------------------ */

function HowItWorks({ language, t }) {
  const [ref, seen] = useInView(0.35);
  const [active, setActive] = useState(-1);
  const [userPicked, setUserPicked] = useState(false);
  const steps = language === "si" ? STEPS_SI : STEPS;

  // Light the steps up one by one when the section scrolls into view.
  useEffect(() => {
    if (!seen || userPicked) return;
    if (reducedMotion()) { setActive(0); return; }
    const timers = [0, 1, 2].map((n) => setTimeout(() => setActive((a) => (userPicked ? a : n)), 350 + n * 900));
    return () => timers.forEach(clearTimeout);
  }, [seen, userPicked]);

  const progress = active < 0 ? 0 : ((active + 1) / steps.length) * 100;

  return (
    <section ref={ref} className="mx-auto max-w-6xl px-5 py-14" aria-labelledby="how">
      <h2 id="how" className="font-serif text-2xl font-semibold text-slate-950">{t("How it works", "මෙය ක්‍රියා කරන ආකාරය")}</h2>

      <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
        <div className="h-full rounded-full bg-blue-700 transition-all duration-700 ease-out motion-reduce:transition-none" style={{ width: `${progress}%` }} />
      </div>

      <ol className="mt-6 grid gap-5 md:grid-cols-3">
        {steps.map(([title, text], i) => {
          const on = i <= active;
          const open = i === active;
          return (
            <li key={title}>
              <button
                type="button"
                onClick={() => { setUserPicked(true); setActive(i); }}
                aria-expanded={open}
                className={`block h-full w-full rounded-lg border bg-white p-5 text-left transition duration-300 hover:-translate-y-1 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${on ? "border-blue-300 shadow-sm" : "border-slate-200"}`}
              >
                <span className="flex items-center gap-3">
                  <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-semibold transition-colors duration-500 ${on ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-500"}`}>{i + 1}</span>
                  <span className="text-sm text-slate-500">{t("Step", "පියවර")} {i + 1}</span>
                </span>
                <span className="mt-3 block font-semibold text-slate-900">{title}</span>
                <span className="mt-1.5 block text-sm leading-6 text-slate-600">{text}</span>
                <span className={`grid transition-all duration-500 motion-reduce:transition-none ${open ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <span className="overflow-hidden">
                    <span className="block rounded-md bg-blue-50 px-3 py-2 text-sm italic text-blue-900">
                      {language === "si" ? STEP_EXAMPLES[i][1] : STEP_EXAMPLES[i][0]}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Explore extras                                                      */
/* ------------------------------------------------------------------ */

// Check these paths against your router.
const PLACES = [
  ["/news", "News", "පුවත්", "Read the latest legal news.", "නවතම නීති පුවත් කියවන්න."],
  ["/student-support", "Student support", "ශිෂ්‍ය සහාය", "Help for people studying law.", "නීතිය හදාරන අයට උපකාර."],
  ["/blog", "Blog", "බ්ලොග්", "Articles on everyday legal questions.", "එදිනෙදා නීති ප්‍රශ්න පිළිබඳ ලිපි."],
  ["/contact", "Contact us", "අප අමතන්න", "Send us a question or feedback.", "ප්‍රශ්නයක් හෝ අදහසක් එවන්න."],
];

const scrollMode = () => (reducedMotion() ? "auto" : "smooth");

// Progress line at the top, plus an "Ask" button after scrolling.
function ScrollTools({ t }) {
  const [y, setY] = useState({ top: 0, ratio: 0 });
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setY({ top: window.scrollY, ratio: max > 0 ? window.scrollY / max : 0 });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const ask = () => {
    const box = document.querySelector("main textarea");
    box?.scrollIntoView({ behavior: scrollMode(), block: "center" });
    box?.focus({ preventScroll: true });
  };
  return (
    <>
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-blue-700" style={{ transform: `scaleX(${y.ratio})` }} />
      <button type="button" onClick={ask} className={`fixed bottom-5 right-5 z-40 rounded-full bg-blue-800 px-5 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-300 hover:bg-blue-900 motion-reduce:transition-none ${y.top > 700 ? "visible opacity-100" : "invisible translate-y-4 opacity-0"}`}>
        {t("Ask your question", "ඔබේ ප්‍රශ්නය අසන්න")}
      </button>
    </>
  );
}

// Blue-gradient panel for exploring other sections of Neethi.
function ExplorePanel({ t }) {
  return (
    <section id="explore" className="mx-auto max-w-6xl px-5 py-14">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#151b54] via-[#1d2770] to-[#2e4097] p-6 text-white shadow-[0_20px_50px_-15px_rgba(21,27,84,0.35)] sm:p-10">
        <div className="relative grid gap-8 md:grid-cols-[2fr_3fr]">
          <div className="flex flex-col justify-between gap-6">
            <div>
              <h2 className="font-serif text-3xl font-semibold">{t("Explore Neethi", "නීති ගවේෂණය කරන්න")}</h2>
              <p className="mt-2 max-w-[30ch] text-sm leading-6 text-blue-100/75">
                {t("Browse legal news, guides, community articles, and direct support.", "නීති පුවත්, මාර්ගෝපදේශ, ප්‍රජා ලිපි සහ සෘජු සහාය පිරික්සන්න.")}
              </p>
            </div>

            <div aria-hidden="true" className="relative my-auto flex h-44 w-44 items-center justify-center self-center md:self-start md:ml-4">
              <div className="absolute inset-4 rounded-full bg-blue-400/20 blur-2xl" />
              <div className="explore-ripple absolute inset-3 rounded-full border border-blue-200/35" />
              <svg viewBox="0 0 180 180" className="explore-orbit absolute inset-0 h-full w-full">
                <circle cx="90" cy="90" r="82" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.25" strokeDasharray="6 8" />
                <circle cx="90" cy="8" r="4" fill="#fbbf24" />
              </svg>
              <svg viewBox="0 0 180 180" className="explore-orbit-reverse absolute inset-0 h-full w-full">
                <circle cx="90" cy="90" r="62" fill="none" stroke="rgba(147,197,253,0.32)" strokeWidth="1.5" strokeDasharray="34 22 14 22" strokeLinecap="round" />
                <circle cx="152" cy="90" r="3" fill="#93c5fd" />
              </svg>
              <div className="explore-float relative grid h-20 w-20 place-items-center rounded-full border border-white/25 bg-white/10 shadow-[0_0_32px_rgba(96,165,250,0.28)] backdrop-blur-sm">
                <svg viewBox="0 0 24 24" className="h-9 w-9 text-amber-300" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v18" />
                  <path d="M8 21h8" />
                  <path d="M5 7h14" />
                  <path d="M5 7l-2.5 5.5a2.7 2.7 0 0 0 5 0L5 7Z" />
                  <path d="M19 7l-2.5 5.5a2.7 2.7 0 0 0 5 0L19 7Z" />
                </svg>
              </div>
            </div>
          </div>
          <ul className="divide-y divide-white/15">
            {PLACES.map(([href, en, si, dEn, dSi]) => (
              <li key={href}>
                <a href={href} className="group flex items-center justify-between gap-4 py-4">
                  <span className="transition-transform duration-300 group-hover:translate-x-2 motion-reduce:transform-none">
                    <span className="block font-serif text-xl">{t(en, si)}</span>
                    <span className="mt-1 block text-sm text-blue-100/70">{t(dEn, dSi)}</span>
                  </span>
                  <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/30 transition group-hover:bg-white group-hover:text-[#151b54]">→</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// Silk ribbons behind the hero, a light around the question box, and a trail from chip to box.
const RIBBONS = [[300, "#3b50b3", 0.09, 30]];

function HeroAmbience() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <style>{`
        @keyframes ribbon { to { transform: translateX(-50%) } }
        .ribbon { animation: ribbon linear infinite; }
        @media (prefers-reduced-motion: reduce) { .ribbon { animation: none } }
      `}</style>
      {RIBBONS.map(([y, color, opacity, time]) => (
        <svg key={y} viewBox="0 0 2880 400" preserveAspectRatio="none" className="ribbon absolute bottom-0 left-0 h-1/4 w-[200%]" style={{ animationDuration: `${time}s` }}>
          <path fill={color} fillOpacity={opacity} d={`M0 ${y}C360 ${y - 150} 1080 ${y + 150} 1440 ${y}S2520 ${y + 150} 2880 ${y}V${y + 70}C2520 ${y + 220} 1800 ${y - 80} 1440 ${y + 70}S360 ${y - 80} 0 ${y + 70}Z`} />
        </svg>
      ))}
    </div>
  );
}

// Sends a short glowing trail from the picked situation to the text box.
function sendTrail(event) {
  const chip = event.target.closest("button");
  const box = document.querySelector("main textarea");
  if (!chip || !box || !box.animate || reducedMotion()) return;
  const a = chip.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  for (let n = 0; n < 8; n++) {
    const dot = document.createElement("span");
    const size = 14 - n;
    dot.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;border-radius:50%;background:#3b82f6;box-shadow:0 0 14px 4px rgba(59,130,246,.55);pointer-events:none;z-index:60;opacity:0`;
    document.body.appendChild(dot);
    dot.animate([
      { transform: `translate(${a.left + a.width / 2}px, ${a.top + a.height / 2}px)`, opacity: 1 },
      { transform: `translate(${b.left + 40}px, ${b.top + 30}px)`, opacity: 0.2 },
    ], { duration: 650, delay: n * 35, easing: "ease-in-out" }).onfinish = () => dot.remove();
  }
  box.animate([{ boxShadow: "inset 0 0 0 0 rgba(59,130,246,0)" }, { boxShadow: "inset 0 0 40px 6px rgba(59,130,246,.3)" }, { boxShadow: "inset 0 0 0 0 rgba(59,130,246,0)" }], { duration: 900, delay: 500 });
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function HomePage() {
  const { language, t } = useLanguage();
  const search = useLegalSearch(language);
  const [content, setContent] = useState(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  useEffect(() => {
    getJson("/api/site-content").then(setContent).catch(() => { });
    getJson("/api/ai-answers/status").then(status => { setAiAvailable(status.enabled); if (!status.enabled) search.setAiEnabled(false); }).catch(() => { setAiAvailable(false); search.setAiEnabled(false); });
  }, []);
  async function submitQuestion(event) {
    event.preventDefault();
    if (!search.aiEnabled) return search.submit(event, false);
    try {
      const status = await getJson("/api/ai-answers/status");
      setAiAvailable(status.enabled);
      if (!status.enabled) {
        search.setAiEnabled(false);
        return search.submit(event, false);
      }
    } catch {
      setAiAvailable(false);
      search.setAiEnabled(false);
      return search.submit(event, false);
    }
    return search.submit(event, true);
  }
  const pageContent = content?.[language] || {};
  const headlineParts = (pageContent.headline || "Understand your situation under Sri Lankan law.").split(/<br\s*\/?\s*>/i).map(part => part.replace(/<[^>]*>/g, "").trim());
  const started = search.result || search.followups.length > 0;
  const stats = Array.isArray(content?.stats) && content.stats.length ? content.stats : DEFAULT_STATS;
  const questionEmpty = !search.question || !search.question.trim();

  return (
    <SiteLayout>
      <ScrollTools t={t} />
      <main>
        <section className="home-hero relative border-b border-blue-100 bg-gradient-to-br from-[#eef1ff] via-[#f8f9ff] to-white">
          <HeroAmbience />
          <div className="shooting-stars" aria-hidden="true"><i /><i /><i /></div>
          <div className="relative mx-auto grid max-w-6xl items-start gap-10 px-5 pt-8 pb-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:pt-12 lg:pb-20">
            <Reveal className="lg:pt-6">
              <span aria-hidden="true" className="mb-5 block h-1 w-14 rounded-full bg-[#3c50b3]" />
              <h1 className="font-serif text-4xl font-bold leading-[1.1] tracking-tight text-slate-950 sm:text-5xl">
                {headlineParts.map((part, index) => <span key={index} className={index ? "block text-blue-700" : "block"}>{part}</span>)}
              </h1>
              <p className="mt-5 max-w-[46ch] text-lg leading-8 text-slate-600">
                {pageContent.intro || t("Describe what happened in your own words. Neethi searches published legal sources and explains what may apply, with the section and page to check.", "සිදු වූ දේ ඔබේම වචනවලින් විස්තර කරන්න. නීති ප්‍රකාශිත ශ්‍රී ලාංකික නීති මූලාශ්‍ර සොයා අදාළ විය හැකි දේ පැහැදිලි කරයි.")}
              </p>
              <ul className="mt-7 space-y-2 text-sm text-slate-700">
                {["Every answer cites a section you can read", "Law can be checked as it stood on a past date", "Information only, never a substitute for a lawyer"].map((line, index) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <svg className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
                    {t(line, ["සෑම පිළිතුරකම ඔබට කියවිය හැකි වගන්තියක් දක්වයි", "පසුගිය දිනයක පැවති නීතිය පරීක්ෂා කළ හැකිය", "මෙය තොරතුරු පමණි; නීතිඥයෙකුට ආදේශකයක් නොවේ"][index])}
                  </li>
                ))}
              </ul>
              {!started && (
                <button type="button" onClick={() => document.getElementById("explore")?.scrollIntoView({ behavior: scrollMode() })} className="mt-10 hidden items-center gap-3 text-sm font-medium text-blue-800 lg:flex">
                  <span className="grid h-10 w-10 place-items-center rounded-full border border-blue-200">
                    <span className="animate-bounce motion-reduce:animate-none" aria-hidden="true">↓</span>
                  </span>
                  {t("See what else is here", "තවත් ඇති දේ බලන්න")}
                </button>
              )}
            </Reveal>

            <Reveal delay={150}>
              {!started && <div onClickCapture={sendTrail}><SituationChips onPick={search.setQuestion} language={language} t={t} /></div>}
              <div className="ask-ring relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-3 -z-10 rounded-3xl bg-gradient-to-br from-[#2e4097]/15 via-[#5267cf]/10 to-transparent blur-xl"
                />
                <QuestionForm question={search.question} setQuestion={search.setQuestion} asOf={search.asOf} setAsOf={search.setAsOf} aiEnabled={search.aiEnabled} setAiEnabled={search.setAiEnabled} aiAvailable={aiAvailable} busy={search.busy} onSubmit={submitQuestion} content={pageContent} examples={pageContent.examples} />
              </div>
              {!started && !search.busy && (
                <TypewriterExample language={language} active={questionEmpty} onUse={search.setQuestion} t={t} />
              )}
              <ThinkingSteps busy={search.busy} t={t} />
              {search.error && <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">{search.error}</p>}
              <FollowUpForm followups={search.followups} answers={search.answers} setAnswers={search.setAnswers} onSubmit={search.continueWith} busy={search.busy} />
            </Reveal>
          </div>
        </section>

        {!started && <StatsStrip stats={stats} language={language} />}

        {search.result && (
          <div className="mx-auto max-w-6xl px-5 pb-16">
            <ResultBrief result={search.result} sources={search.sources} onAskAnother={search.reset} />
          </div>
        )}

        {!started && <HowItWorks language={language} t={t} />}
        {!started && <ExplorePanel t={t} />}
      </main>
    </SiteLayout>
  );
}

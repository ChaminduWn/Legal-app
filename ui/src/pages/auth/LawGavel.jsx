export default function LawGavel({ className = "" }) {
  const sparks = [
    { x: 130, dx: "-70px", dy: "-44px", r: 2.4 },
    { x: 130, dx: "-44px", dy: "-62px", r: 1.8 },
    { x: 130, dx: "-18px", dy: "-72px", r: 2.2 },
    { x: 130, dx: "18px", dy: "-70px", r: 1.8 },
    { x: 130, dx: "46px", dy: "-58px", r: 2.4 },
    { x: 130, dx: "72px", dy: "-40px", r: 1.8 },
    { x: 130, dx: "-88px", dy: "-16px", r: 1.6 },
    { x: 130, dx: "88px", dy: "-18px", r: 1.6 },
  ];

  const stars = [
    { cx: 62, cy: 52, r: 1.6, d: "0s" },
    { cx: 262, cy: 40, r: 1.4, d: "1.2s" },
    { cx: 286, cy: 128, r: 1.8, d: "2.1s" },
    { cx: 40, cy: 150, r: 1.4, d: "0.6s" },
    { cx: 224, cy: 22, r: 1.2, d: "1.7s" },
    { cx: 96, cy: 20, r: 1.2, d: "2.6s" },
  ];

  return (
    <div className={`relative mx-auto w-full max-w-[340px] ${className}`} aria-hidden="true">
      <style>{`
        .lg-svg { overflow: visible; }

        /* ambient */
        .lg-orbit-a { transform-box: fill-box; transform-origin: center; animation: lg-spin 48s linear infinite; }
        .lg-orbit-b { transform-box: fill-box; transform-origin: center; animation: lg-spin 70s linear infinite reverse; }
        .lg-halo    { transform-box: fill-box; transform-origin: center; animation: lg-breathe 5s ease-in-out infinite; }
        .lg-star    { animation: lg-twinkle 3.2s ease-in-out infinite; }

        /* gavel + impact (one 4.2s cycle, impact lands at 54%) */
        .lg-gavel { transform-box: view-box; transform-origin: 262px 111px; transform: rotate(14deg); animation: lg-strike 4.2s infinite; }
        .lg-block { transform-box: fill-box; transform-origin: bottom; animation: lg-squash 4.2s infinite; }
        .lg-flash { transform-box: fill-box; transform-origin: center; opacity: 0; animation: lg-flash 4.2s ease-out infinite; }
        .lg-ring  { transform-box: fill-box; transform-origin: center; opacity: 0; vector-effect: non-scaling-stroke; animation: lg-ripple 4.2s ease-out infinite; }
        .lg-ring-2 { animation-delay: .14s; }
        .lg-ring-3 { animation-delay: .28s; }
        .lg-spark { opacity: 0; animation: lg-spark 4.2s ease-out infinite; }

        @keyframes lg-spin    { to { transform: rotate(360deg); } }
        @keyframes lg-breathe { 0%,100% { transform: scale(1); opacity: .9; } 50% { transform: scale(1.06); opacity: 1; } }
        @keyframes lg-twinkle { 0%,100% { opacity: .15; } 50% { opacity: .9; } }

        @keyframes lg-strike {
          0%   { transform: rotate(32deg); animation-timing-function: ease-in-out; }
          38%  { transform: rotate(32deg); animation-timing-function: ease-out; }
          46%  { transform: rotate(38deg); animation-timing-function: cubic-bezier(.7,0,1,.7); }
          54%  { transform: rotate(0deg);  animation-timing-function: ease-out; }
          58%  { transform: rotate(7deg);  animation-timing-function: ease-in; }
          62%  { transform: rotate(0deg);  animation-timing-function: ease-out; }
          66%  { transform: rotate(2.5deg);animation-timing-function: ease-in; }
          70%  { transform: rotate(0deg);  animation-timing-function: ease-in-out; }
          100% { transform: rotate(32deg); }
        }
        @keyframes lg-squash {
          0%, 53%, 68%, 100% { transform: scaleY(1) translateY(0); }
          55% { transform: scaleY(.9) translateY(1px); }
          61% { transform: scaleY(.96); }
        }
        @keyframes lg-flash {
          0%, 53% { transform: scale(.4); opacity: 0; }
          55%     { transform: scale(1);  opacity: .95; }
          75%,100%{ transform: scale(1.8); opacity: 0; }
        }
        @keyframes lg-ripple {
          0%, 54% { transform: scale(.4); opacity: 0; }
          56%     { opacity: .8; }
          92%,100%{ transform: scale(5.5); opacity: 0; }
        }
        @keyframes lg-spark {
          0%, 54% { transform: translate(0,0) scale(.6); opacity: 0; }
          56%     { opacity: 1; }
          74%,100%{ transform: translate(var(--dx), var(--dy)) scale(.15); opacity: 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          .lg-orbit-a, .lg-orbit-b, .lg-halo, .lg-star,
          .lg-gavel, .lg-block, .lg-flash, .lg-ring, .lg-spark { animation: none !important; }
          .lg-star { opacity: .5; }
        }
      `}</style>

      <svg className="lg-svg" viewBox="0 0 320 260" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="lg-halo-g" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fcd34d" stopOpacity=".28" />
            <stop offset="60%" stopColor="#f59e0b" stopOpacity=".08" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="lg-flash-g" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="1" />
            <stop offset="45%" stopColor="#fcd34d" stopOpacity=".6" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          {/* wood: dark edge > light centre > dark edge, across the cylinder */}
          <linearGradient id="lg-wood-h" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4a2410" />
            <stop offset="22%" stopColor="#8a4b22" />
            <stop offset="45%" stopColor="#b9703a" />
            <stop offset="70%" stopColor="#7a3f1c" />
            <stop offset="100%" stopColor="#3b1c0b" />
          </linearGradient>
          <linearGradient id="lg-wood-v" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b9703a" />
            <stop offset="50%" stopColor="#8a4b22" />
            <stop offset="100%" stopColor="#4a2410" />
          </linearGradient>
          <linearGradient id="lg-brass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#b45309" />
            <stop offset="30%" stopColor="#fde68a" />
            <stop offset="55%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <linearGradient id="lg-brass-v" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <linearGradient id="lg-block-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a8622f" />
            <stop offset="100%" stopColor="#4a2410" />
          </linearGradient>
          <filter id="lg-shadow" x="-30%" y="-30%" width="160%" height="180%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity=".45" />
          </filter>
        </defs>

        {/* ambient emblem */}
        <circle className="lg-halo" cx="165" cy="128" r="118" fill="url(#lg-halo-g)" />
        <circle cx="165" cy="128" r="96" stroke="#fcd34d" strokeOpacity=".14" strokeWidth="1" />
        <g className="lg-orbit-a">
          <circle cx="165" cy="128" r="112" stroke="#fcd34d" strokeOpacity=".35" strokeWidth="1" strokeDasharray="2 9" strokeLinecap="round" />
        </g>
        <g className="lg-orbit-b">
          <circle cx="165" cy="128" r="104" stroke="#e2e8f0" strokeOpacity=".16" strokeWidth="1" strokeDasharray="28 14 4 14" />
        </g>
        {stars.map((s, i) => (
          <circle key={i} className="lg-star" cx={s.cx} cy={s.cy} r={s.r} fill="#fde68a" style={{ animationDelay: s.d }} />
        ))}

        {/* ground contact shadow */}
        <ellipse cx="130" cy="188" rx="74" ry="9" fill="#000" opacity=".4" />

        {/* shockwave rings on the ground */}
        <ellipse className="lg-ring" cx="130" cy="186" rx="34" ry="6" stroke="#fcd34d" strokeWidth="1.5" />
        <ellipse className="lg-ring lg-ring-2" cx="130" cy="186" rx="34" ry="6" stroke="#fde68a" strokeWidth="1.2" />
        <ellipse className="lg-ring lg-ring-3" cx="130" cy="186" rx="34" ry="6" stroke="#fcd34d" strokeWidth="1" />

        {/* base plate */}
        <g filter="url(#lg-shadow)">
          <rect x="64" y="172" width="132" height="13" rx="4" fill="url(#lg-wood-v)" />
          <rect x="64" y="172" width="132" height="2.5" rx="1.25" fill="#fde68a" opacity=".35" />
        </g>

        {/* sound block */}
        <g className="lg-block">
          <rect x="82" y="150" width="96" height="23" rx="3" fill="url(#lg-block-g)" />
          <rect x="82" y="150" width="96" height="3" rx="1.5" fill="#fde68a" opacity=".35" />
          {/* brass rim */}
          <rect x="78" y="166" width="104" height="7" rx="2" fill="url(#lg-brass-v)" />
          {/* grain */}
          <g stroke="#2a1306" strokeOpacity=".35" strokeWidth=".8" strokeLinecap="round">
            <path d="M92 158 Q118 155 146 158 T170 157" />
            <path d="M92 162 Q122 160 150 162 T170 161" />
          </g>
        </g>

        {/* impact flash */}
        <ellipse className="lg-flash" cx="130" cy="150" rx="62" ry="14" fill="url(#lg-flash-g)" />

        {/* sparks */}
        {sparks.map((s, i) => (
          <circle
            key={i}
            className="lg-spark"
            cx={s.x}
            cy="148"
            r={s.r}
            fill={i % 2 ? "#fde68a" : "#fbbf24"}
            style={{ "--dx": s.dx, "--dy": s.dy }}
          />
        ))}

        {/* gavel */}
        <g className="lg-gavel">
          {/* handle */}
          <path d="M146 105 L262 108 Q267.5 111 262 114 L146 117 Z" fill="url(#lg-wood-v)" />
          <path d="M150 107.5 L260 109.5" stroke="#fde68a" strokeOpacity=".28" strokeWidth="1.2" strokeLinecap="round" />
          {/* grip rings + pommel */}
          <rect x="236" y="105.5" width="4" height="11" rx="1.5" fill="url(#lg-brass-v)" />
          <rect x="246" y="106" width="4" height="10" rx="1.5" fill="url(#lg-brass-v)" />
          <circle cx="266" cy="111" r="6.5" fill="url(#lg-brass-v)" />
          <circle cx="264.5" cy="109.5" r="2" fill="#fffbeb" opacity=".55" />

          {/* head */}
          <rect x="110" y="72" width="40" height="78" rx="6" fill="url(#lg-wood-h)" />
          {/* grain */}
          <g stroke="#2a1306" strokeOpacity=".3" strokeWidth=".9" strokeLinecap="round">
            <path d="M121 84  Q124 110 121 138" />
            <path d="M130 82  Q133 112 130 140" />
            <path d="M139 84  Q136 110 139 138" />
          </g>
          {/* specular highlight */}
          <rect x="116" y="84" width="4" height="54" rx="2" fill="#fde68a" opacity=".22" />
          {/* collar where the handle joins */}
          <rect x="146" y="100" width="7" height="22" rx="2" fill="url(#lg-brass-v)" />
          {/* brass bands */}
          <rect x="108" y="72" width="44" height="10" rx="3" fill="url(#lg-brass)" />
          <rect x="108" y="140" width="44" height="10" rx="3" fill="url(#lg-brass)" />
          <rect x="110" y="74" width="40" height="1.6" rx=".8" fill="#fffbeb" opacity=".55" />
          <rect x="110" y="142" width="40" height="1.6" rx=".8" fill="#fffbeb" opacity=".55" />
        </g>
      </svg>
    </div>
  );
}
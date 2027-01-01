"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";

const LINE = "#5a2a1e";
const SKIN = "#ffd3ac";
const COAT_LINE = "#41454f";

const Paint = createContext({});

const MOODS = {
  namaste: { label: "Namaste", say: "Namaste! How can I help you today?" },
  thumbs: { label: "Great", say: "You are doing great!" },
  checklist: { label: "Checklist", say: "Let's go through your checklist." },
  listen: { label: "Check-up", say: "Take a deep breath for me." },
  love: { label: "Care", say: "Take good care of yourself." },
  dance: { label: "Dance", say: "A little movement is good for you!" },
  sleep: { label: "Sleep", say: "Zzz..." },
};
const EXTRA_SAY = {
  surprised: "Oh! You are back!",
  dizzy: "Whoa, too many taps!",
};

const CSS = `
.mb-root svg { overflow: visible; }
.mb-root .o { transform-box: view-box; }
.mb-breathe { animation: mb-breathe 3.2s ease-in-out infinite; transform-origin: 150px 390px; }
.mb-blink { animation: mb-blink 4.5s infinite; transform-origin: 150px 156px; }
.mb-jump { animation: mb-jump .65s cubic-bezier(.3,.7,.4,1); transform-origin: 150px 390px; }
.mb-dance { animation: mb-dance .8s ease-in-out infinite; transform-origin: 150px 390px; }
.mb-dizzy { animation: mb-dizzy .6s linear infinite; transform-origin: 150px 260px; }
.mb-wave { animation: mb-wave .7s ease-in-out infinite; transform-origin: 228px 268px; }
.mb-pop { animation: mb-pop .35s cubic-bezier(.2,1.6,.4,1); }
.mb-float { animation: mb-float 2.4s ease-out infinite; opacity: 0; }
.mb-beat { animation: mb-beat .9s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
.mb-spin { animation: mb-spin 1s linear infinite; transform-box: fill-box; transform-origin: center; }
@keyframes mb-breathe { 50% { transform: scale(1.008, 1.018); } }
@keyframes mb-blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.08); } }
@keyframes mb-jump { 0% { transform: none; } 20% { transform: scale(1.08,.9); } 55% { transform: translateY(-38px) scale(.96,1.05); } 85% { transform: scale(1.05,.95); } 100% { transform: none; } }
@keyframes mb-dance { 0%,100% { transform: rotate(-6deg); } 25%,75% { transform: translateY(-14px); } 50% { transform: rotate(6deg); } }
@keyframes mb-dizzy { 25% { transform: rotate(3deg); } 75% { transform: rotate(-3deg); } }
@keyframes mb-wave { 50% { transform: rotate(16deg); } }
@keyframes mb-pop { from { transform: scale(.7); opacity: 0; } }
@keyframes mb-float { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(-70px); opacity: 0; } }
@keyframes mb-beat { 50% { transform: scale(1.25); } }
@keyframes mb-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .mb-root * { animation: none !important; } .mb-float { opacity: 1; } }
`;

const HEART = "M0 6C-14-3-8-14 0-6C8-14 14-3 0 6Z";

/* Layered strokes give the sleeves a rounded, lit-from-top-left look */
function Sleeve({ d }) {
  const line = { d, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  return (
    <>
      <path {...line} stroke="#14213d" strokeOpacity=".16" strokeWidth="36" transform="translate(3 6)" />
      <path {...line} stroke={COAT_LINE} strokeWidth="32" />
      <path {...line} stroke="#c9d1e3" strokeWidth="28" />
      <path {...line} stroke="#eef1f8" strokeWidth="21" transform="translate(-1.5 -2.5)" />
      <path {...line} stroke="#ffffff" strokeWidth="9" transform="translate(-4 -5)" />
    </>
  );
}

function Hand({ x, y }) {
  const paint = useContext(Paint);
  return (
    <g>
      <circle cx={x} cy={y} r="15" fill={paint.skin} stroke={LINE} strokeWidth="2.5" />
      <ellipse cx={x - 5} cy={y - 6} rx="5" ry="3" fill="#fff" opacity=".45" />
    </g>
  );
}

function Arms({ mood }) {
  const { skin } = useContext(Paint);
  if (mood === "namaste" || mood === "love") {
    return (
      <>
        <Sleeve d="M108 254 L88 306 L136 300" />
        <Sleeve d="M192 254 L212 306 L164 300" />
        <g fill={skin} stroke={LINE} strokeWidth="3" strokeLinejoin="round">
          <path d="M150 248 C141 256 135 278 132 296 C136 308 146 310 150 304 Z" />
          <path d="M150 248 C159 256 165 278 168 296 C164 308 154 310 150 304 Z" />
        </g>
      </>
    );
  }
  if (mood === "thumbs") {
    return (
      <>
        <Sleeve d="M108 254 L78 296 L106 320" />
        <Hand x={110} y={322} />
        <Sleeve d="M192 254 L222 300 L230 268" />
        <g className="mb-pop o" style={{ transformOrigin: "232px 262px" }}>
          <path d="M224 244 C222 228 238 226 237 240 L237 248 C252 248 252 258 248 262 C252 268 250 274 245 276 C245 284 236 286 222 282 C214 270 216 254 224 244 Z" fill={skin} stroke={LINE} strokeWidth="3" strokeLinejoin="round" />
        </g>
      </>
    );
  }
  if (mood === "checklist") {
    return (
      <>
        <Sleeve d="M108 254 L84 302 L100 322" />
        <g transform="rotate(-14 92 298)">
          <rect x="58" y="258" width="66" height="84" rx="6" fill="#a86b43" stroke={LINE} strokeWidth="3" />
          <rect x="65" y="268" width="52" height="68" rx="2" fill="#fffaf0" />
          <rect x="77" y="251" width="28" height="15" rx="4" fill="#aab0bc" stroke={COAT_LINE} strokeWidth="2.500" />
          {[282, 300, 318].map((y, i) => (
            <g key={y} stroke="#8b8f99" strokeWidth="2.500" fill="none" strokeLinecap="round">
              <rect x="71" y={y - 5} width="9" height="9" />
              <path d={`M86 ${y}h24`} />
              {i < 2 && <path d={`M72 ${y - 1}l3 4 7-9`} stroke="#14855f" strokeWidth="3" />}
            </g>
          ))}
        </g>
        <Hand x={72} y={322} />
        <Sleeve d="M192 254 L226 292 L244 272" />
        <Hand x={246} y={268} />
        <path d="M250 262 L268 248" stroke={LINE} strokeWidth="13" strokeLinecap="round" />
        <path d="M250 262 L268 248" stroke={SKIN} strokeWidth="8" strokeLinecap="round" />
      </>
    );
  }
  if (mood === "sleep") {
    return (
      <>
        <Sleeve d="M108 254 L90 312" />
        <Sleeve d="M192 254 L210 312" />
        <Hand x={89} y={322} />
        <Hand x={211} y={322} />
      </>
    );
  }
  // listen, dance, surprised, dizzy: arms out and waving
  return (
    <>
      <Sleeve d="M108 254 L76 296 L66 262" />
      <Hand x={64} y={252} />
      <g className="mb-wave o">
        <Sleeve d="M192 254 L228 268 L246 236" />
        <g stroke={LINE} strokeWidth="11" strokeLinecap="round">
          <path d="M249 226L241 206M249 226L252 203M249 226L263 208M249 226L268 221" />
        </g>
        <g stroke={SKIN} strokeWidth="6" strokeLinecap="round">
          <path d="M249 226L241 206M249 226L252 203M249 226L263 208M249 226L268 221" />
        </g>
        <Hand x={249} y={226} />
      </g>
      {mood === "listen" && (
        <g>
          <circle cx="64" cy="244" r="17" fill="#c9ced8" stroke={COAT_LINE} strokeWidth="4" />
          <circle cx="64" cy="244" r="8" fill="#8d94a3" />
        </g>
      )}
    </>
  );
}

function Mouth({ mood, happy }) {
  if (mood === "surprised") return <ellipse cx="150" cy="192" rx="8" ry="10" fill="#8c2f2a" stroke={LINE} strokeWidth="3" />;
  if (mood === "dizzy") return <path d="M134 193q8-9 16 0t16 0" fill="none" stroke={LINE} strokeWidth="3.500" strokeLinecap="round" />;
  if (mood === "sleep") return <circle cx="150" cy="191" r="4" fill="#8c2f2a" />;
  if (happy || mood === "listen" || mood === "dance") {
    return (
      <>
        <path d="M134 184 Q150 214 166 184 Z" fill="#8c2f2a" stroke={LINE} strokeWidth="3" strokeLinejoin="round" />
        <path d="M143 196 Q150 190 158 196 Q151 203 143 196Z" fill="#ff7c86" />
      </>
    );
  }
  return <path d="M137 188 Q150 200 163 188" fill="none" stroke={LINE} strokeWidth="3.500" strokeLinecap="round" />;
}

export default function Mascot({ size = 340, controls = true, interactive = true, onBubbleHeightChange }) {
  const id = useId().replace(/:/g, "");
  const svgRef = useRef(null);
  const bubbleRef = useRef(null);
  const headRef = useRef(null);
  const faceRef = useRef(null);
  const hatRef = useRef(null);
  const earsRef = useRef(null);
  const tiltRef = useRef(null);
  const shadowRef = useRef(null);
  const pupils = useRef([]);
  const target = useRef({ x: 0, y: 0 });
  const taps = useRef([]);
  const timers = useRef({});
  const dozed = useRef(false); // true only when he fell asleep by himself
  const blinkRef = useRef(null);

  const [mood, setMood] = useState("namaste");
  const [hover, setHover] = useState(false);
  const [jump, setJump] = useState(0);
  const [bubble, setBubble] = useState(MOODS.namaste.say);

  const show = useCallback((next, ms) => {
    clearTimeout(timers.current.revert);
    setMood(next);
    setBubble(MOODS[next]?.say ?? EXTRA_SAY[next]);
    if (ms) timers.current.revert = setTimeout(() => {
      setMood("namaste");
      setBubble(MOODS.namaste.say);
    }, ms);
  }, []);

  const moodRef = useRef(mood);
  useEffect(() => { moodRef.current = mood; }, [mood]);
  useEffect(() => {
    if (blinkRef.current) {
      blinkRef.current.style.animationDuration = `${3.8 + Math.random() * 3}s`;
    }
  }, []);

  useEffect(() => {
    if (!bubbleRef.current || typeof onBubbleHeightChange !== "function") return;

    const update = () => {
      onBubbleHeightChange(bubbleRef.current?.getBoundingClientRect().height ?? 0);
    };
    update();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(bubbleRef.current);
    return () => observer.disconnect();
  }, [bubble, onBubbleHeightChange]);

  /* Eyes and head follow the pointer; no re-render per mouse move */
  useEffect(() => {
    const current = { x: 0, y: 0 };
    let frame;

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shift = (ref, x, y) => ref.current?.setAttribute("transform", `translate(${x} ${y})`);

    const tick = () => {
      current.x += (target.current.x - current.x) * 0.15;
      current.y += (target.current.y - current.y) * 0.15;
      pupils.current.forEach((p) => p?.setAttribute("transform", `translate(${current.x * 5} ${current.y * 5})`));
      headRef.current?.setAttribute("transform", `translate(${current.x * 3} ${current.y * 2}) rotate(${current.x * 4} 150 225)`);
      // Nearer layers travel further than far ones, which reads as depth
      shift(faceRef, current.x * 7, current.y * 5);
      shift(hatRef, current.x * -2, current.y * 1.5);
      shift(earsRef, current.x * -5, current.y * -2);
      shift(shadowRef, current.x * -10, 0);
      if (tiltRef.current && !calm) tiltRef.current.style.transform = `rotateY(${current.x * 16}deg) rotateX(${current.y * -8}deg)`;
      frame = requestAnimationFrame(tick);
    };

    const doze = () => {
      dozed.current = true;
      show("sleep");
    };

    const armSleep = () => {
      clearTimeout(timers.current.sleep);
      timers.current.sleep = setTimeout(doze, 15000);
    };

    const wake = () => {
      if (moodRef.current === "sleep" && dozed.current) {
        dozed.current = false;
        show("surprised", 1600);
      }
      armSleep();
    };

    const move = (e) => {
      const box = svgRef.current?.getBoundingClientRect();
      if (!box) return;
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height * 0.36);
      const length = Math.hypot(dx, dy) || 1;
      const strength = Math.min(1, length / 160);
      target.current = { x: (dx / length) * strength, y: (dy / length) * strength };
      wake();
    };

    // Pointer left the window: look ahead, then doze off
    const leave = () => {
      target.current = { x: 0, y: 0 };
      clearTimeout(timers.current.sleep);
      timers.current.sleep = setTimeout(doze, 4000);
    };

    const page = document.documentElement;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", move);
    page.addEventListener("mouseleave", leave);
    page.addEventListener("mouseenter", wake);
    armSleep();
    frame = requestAnimationFrame(tick);
    const saved = timers.current;

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      page.removeEventListener("mouseleave", leave);
      page.removeEventListener("mouseenter", wake);
      clearTimeout(saved.sleep);
      clearTimeout(saved.revert);
    };
  }, [show]);

  const tap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2000), now];
    setJump((n) => n + 1);
    if (taps.current.length >= 5) {
      taps.current = [];
      show("dizzy", 2500);
    } else if (mood === "sleep") show("surprised", 1600);
    else {
      const order = ["thumbs", "checklist", "listen", "love", "namaste"];
      show(order[(order.indexOf(mood) + 1) % order.length]);
    }
  };

  const happy = hover || mood === "thumbs";
  const closed = mood === "sleep" || mood === "love";
  const motion = mood === "dance" ? "mb-dance" : mood === "dizzy" ? "mb-dizzy" : "";

  const url = (name) => `url(#${id}${name})`;
  const paint = { skin: url("skin") };
  const Visual = interactive ? "button" : "div";

  return (
    <Paint.Provider value={paint}>
      <div className="mb-root" style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 12, maxWidth: "100%" }}>
        <style>{CSS}</style>

        <div ref={bubbleRef} key={bubble} className="mb-pop" role="status" style={{ background: "#fff", color: "#14213d", border: "2px solid #14213d", borderRadius: 18, padding: "10px 16px", fontSize: 14, fontWeight: 700, textAlign: "center", maxWidth: size, transition: "height 300ms ease, opacity 300ms ease" }}>
          {bubble}
        </div>

        <Visual
          type={interactive ? "button" : undefined}
          onClick={interactive ? tap : undefined}
          onDoubleClick={interactive ? () => show("dance", 4000) : undefined}
          onPointerEnter={interactive ? () => setHover(true) : undefined}
          onPointerLeave={interactive ? () => setHover(false) : undefined}
          aria-label="Doctor mascot. Press to change mood."
          role={interactive ? undefined : "img"}
          style={{ background: "none", border: 0, padding: 0, cursor: interactive ? "pointer" : "default", width: size, maxWidth: "100%", touchAction: "manipulation" }}
        >
          <div style={{ perspective: 900 }}>
            <div ref={tiltRef}>
              <svg ref={svgRef} viewBox="0 0 300 410" width="100%" style={{ filter: "drop-shadow(0 10px 10px rgba(60,30,10,.18))" }}>
                <defs>
                  <pattern id={`${id}d`} width="26" height="30" patternUnits="userSpaceOnUse" x="7" y="4">
                    <rect width="26" height="30" fill="#f6b7a0" />
                    <path d="M13 0L26 15L13 30L0 15Z" fill="#c63d45" />
                    <path d="M13 5L22 15L13 25L4 15Z" fill="#fbe0c4" />
                    <path d="M13 9L18 15L13 21L8 15Z" fill="#6e2138" />
                    <path d="M13 13l2 2-2 2-2-2z" fill="#f29a45" />
                    <path d="M0 0l5 0-5 6zM26 0l-5 0 5 6zM0 30l5 0-5-6zM26 30l-5 0 5-6z" fill="#4b5563" />
                  </pattern>
                  <radialGradient id={`${id}skin`} cx=".36" cy=".3" r=".8">
                    <stop offset="0" stopColor="#fff0dc" />
                    <stop offset=".55" stopColor="#ffd0a6" />
                    <stop offset="1" stopColor="#e79c74" />
                  </radialGradient>
                  <radialGradient id={`${id}coat`} cx=".4" cy=".25" r=".85">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset=".6" stopColor="#f0f3fa" />
                    <stop offset="1" stopColor="#b9c2d8" />
                  </radialGradient>
                  <radialGradient id={`${id}hair`} cx=".38" cy=".2" r=".9">
                    <stop offset="0" stopColor="#a86a47" />
                    <stop offset=".55" stopColor="#74402a" />
                    <stop offset="1" stopColor="#43200f" />
                  </radialGradient>
                  <radialGradient id={`${id}shoe`} cx=".36" cy=".3" r=".8">
                    <stop offset="0" stopColor="#d98a5c" />
                    <stop offset=".6" stopColor="#96502e" />
                    <stop offset="1" stopColor="#55260f" />
                  </radialGradient>
                  <radialGradient id={`${id}shirt`} cx=".36" cy=".3" r=".8">
                    <stop offset="0" stopColor="#ff6a6a" />
                    <stop offset="1" stopColor="#a81f31" />
                  </radialGradient>
                  <radialGradient id={`${id}iris`} cx=".5" cy=".75" r=".8">
                    <stop offset="0" stopColor="#b8683a" />
                    <stop offset=".6" stopColor="#6b3420" />
                    <stop offset="1" stopColor="#2b1008" />
                  </radialGradient>
                  <radialGradient id={`${id}metal`} cx=".36" cy=".3" r=".8">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset=".45" stopColor="#bcc4d4" />
                    <stop offset="1" stopColor="#646d82" />
                  </radialGradient>
                  <radialGradient id={`${id}shade`} cx=".34" cy=".25" r=".85">
                    <stop offset="0" stopColor="#ffffff" stopOpacity=".55" />
                    <stop offset=".45" stopColor="#ffffff" stopOpacity="0" />
                    <stop offset="1" stopColor="#3a0d12" stopOpacity=".55" />
                  </radialGradient>
                  <radialGradient id={`${id}floor`} cx=".5" cy=".5" r=".5">
                    <stop offset="0" stopColor="#3b2308" stopOpacity=".42" />
                    <stop offset="1" stopColor="#3b2308" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id={`${id}pants`} x1="0" x2="1">
                    <stop offset="0" stopColor="#b4b6be" />
                    <stop offset="1" stopColor="#62646d" />
                  </linearGradient>
                </defs>

                <g ref={shadowRef}>
                  <ellipse cx="150" cy="390" rx="104" ry="18" fill={url("floor")} />
                </g>

                <g key={jump} className={jump ? "mb-jump o" : ""}>
                  <g className={`${motion} o`}>
                    <g className="mb-breathe o">
                      {/* legs and shoes */}
                      <g stroke={COAT_LINE} strokeWidth="3" strokeLinejoin="round">
                        <path d="M114 326h33l-3 52h-27zM153 326h33l-3 52h-27z" fill={url("pants")} />
                      </g>
                      <g fill={url("shoe")} stroke={LINE} strokeWidth="3">
                        <path d="M118 374h27v14q-1 7-18 6t-24-3q-2-12 15-17z" />
                        <path d="M155 374h27q17 5 15 17-7 2-24 3t-18-6z" />
                      </g>

                      {/* coat */}
                      <path d="M112 232 Q150 220 188 232 Q204 240 203 270 L206 345 Q150 358 94 345 L97 270 Q96 240 112 232Z" fill={url("coat")} stroke={COAT_LINE} strokeWidth="2.5" />
                      {/* shoe shine, coat folds and the shadow the head casts */}
                      <path d="M124 380q8-4 14 0M162 380q8-4 14 0" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
                      <path d="M105 292q10 22 4 48M196 290q-11 24-3 52" fill="none" stroke="#a9b3cc" strokeWidth="4" strokeLinecap="round" opacity=".6" />
                      <ellipse cx="150" cy="235" rx="46" ry="14" fill="#1d2748" opacity=".18" />
                      <path d="M130 228 L150 284 L170 228Z" fill={url("shirt")} stroke={LINE} strokeWidth="3" strokeLinejoin="round" />
                      <path d="M150 240v40" stroke={LINE} strokeWidth="2" />
                      <g fill="none" stroke={COAT_LINE} strokeWidth="3" strokeLinejoin="round">
                        <path d="M130 228 L124 262 L134 266 L129 272 L150 300 L171 272 L166 266 L176 262 L170 228" />
                        <path d="M150 300v50M108 308h28v26q-14 6-28 0zM164 308h28v26q-14 6-28 0z" />
                      </g>
                      {[312, 336].map((y) => <circle key={y} cx="157" cy={y} r="4" fill="#dfe2e8" stroke={COAT_LINE} strokeWidth="2" />)}

                      {/* stethoscope */}
                      <g fill="none" stroke="#4a4e58" strokeWidth="6" strokeLinecap="round">
                        <path d="M124 228 C112 258 112 278 118 292 M176 228 C190 248 190 266 184 276" />
                      </g>
                      <circle cx="184" cy="282" r="10" fill={url("metal")} stroke={COAT_LINE} strokeWidth="2.5" />
                      <path d="M109 304q-4-16 9-16t9 16" fill="none" stroke="#4a4e58" strokeWidth="4" />

                      <g>
                        <rect x="164" y="292" width="30" height="13" rx="3" fill="#fff" stroke={COAT_LINE} strokeWidth="1.5" />
                        <circle cx="170" cy="298.5" r="3" fill="#d9363e" />
                        <path d="M177 296h12M177 301h8" stroke="#8b93a7" strokeWidth="1.5" strokeLinecap="round" />
                      </g>

                      <Arms mood={mood} />

                      {/* head */}
                      <g ref={headRef}>
                        <g ref={earsRef}>
                          {[78, 222].map((x) => (
                            <g key={x}>
                              <circle cx={x} cy="168" r="19" fill={url("skin")} stroke={LINE} strokeWidth="3" />
                              <circle cx={x} cy="169" r="9" fill="#f3a985" />
                            </g>
                          ))}
                        </g>
                        <path d="M84 112 Q150 82 216 112 L218 170 Q214 228 150 228 Q86 228 82 170Z" fill={url("skin")} stroke={LINE} strokeWidth="2.5" />
                        {/* forehead shadow under the hair */}
                        <path d="M88 136 Q116 142 130 128 Q142 142 166 146 L162 134 Q186 144 208 130 L210 124 L90 124Z" fill="#b8603d" opacity=".28" />
                        <path d="M82 154 Q76 108 96 96 L208 96 Q226 112 218 154 Q208 142 206 118 Q184 134 160 122 L166 136 Q140 132 130 118 Q116 132 96 128 Q94 146 82 154Z" fill={url("hair")} stroke={LINE} strokeWidth="2.5" strokeLinejoin="round" />
                        <path d="M98 122q8-14 30-16M136 120q8 8 22 11M188 128q12-6 17-16" fill="none" stroke="#c98a62" strokeWidth="3" strokeLinecap="round" opacity=".6" />

                        {/* Dhaka topi, with a shading layer for volume */}
                        <g ref={hatRef}>
                          <path d="M80 112 L94 58 Q102 38 128 26 Q150 12 166 20 Q204 36 212 62 L222 112 Q150 94 80 112Z" fill={`url(#${id}d)`} stroke={LINE} strokeWidth="3" strokeLinejoin="round" />
                          <path d="M80 112 L94 58 Q102 38 128 26 Q150 12 166 20 Q204 36 212 62 L222 112 Q150 94 80 112Z" fill={url("shade")} />
                          <path d="M104 52q18-24 48-30" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".5" />
                          <path d="M83 107Q150 89 219 107" fill="none" stroke="#5b1d2b" strokeWidth="6" opacity=".55" />
                        </g>

                        <g ref={faceRef}>
                          {/* brows */}
                          <g stroke={LINE} strokeWidth="6" strokeLinecap="round" fill="none">
                            <path d={mood === "surprised" ? "M107 127q10-8 21-4M172 123q11-4 21 4" : mood === "dizzy" ? "M108 140l20-7M172 133l20 7" : "M108 137q10-6 20-3M172 134q10-3 20 3"} />
                          </g>

                          {/* eyes */}
                          {mood === "dizzy" ? (
                            [118, 182].map((x) => (
                              <path key={x} className="mb-spin" d={`M${x} 162a3 3 0 013 3 6 6 0 01-9 2 9 9 0 012-14 12 12 0 0117 9`} fill="none" stroke={LINE} strokeWidth="3" strokeLinecap="round" />
                            ))
                          ) : closed ? (
                            <path d="M106 160q12 11 24 0M170 160q12 11 24 0" fill="none" stroke={LINE} strokeWidth="4" strokeLinecap="round" />
                          ) : (
                            <g
                              className="mb-blink o"
                              ref={blinkRef}
                              style={{ animationDuration: "5.3s" }}
                            >
                              {[118, 182].map((x, i) => (
                                <g key={x}>
                                  <ellipse cx={x} cy="161" rx="14" ry="16" fill="#fff" stroke={LINE} strokeWidth="2.500" />
                                  <g ref={(el) => { pupils.current[i] = el; }}>
                                    <circle cx={x} cy="162" r={mood === "surprised" ? 7.5 : 11} fill={url("iris")} />
                                    <circle cx={x} cy="162" r="5" fill="#25100a" />
                                    <circle cx={x + 3.500} cy="157" r="3.500" fill="#fff" />
                                    <circle cx={x - 3} cy="167" r="1.800" fill="#fff" />
                                  </g>
                                </g>
                              ))}
                            </g>
                          )}

                          {/* glasses with a soft shadow and lens glare */}
                          <g fill="none" stroke="#a4502c" strokeOpacity=".22" strokeWidth="4" transform="translate(1 5)">
                            <rect x="97" y="142" width="43" height="38" rx="13" />
                            <rect x="160" y="142" width="43" height="38" rx="13" />
                          </g>
                          <path d="M104 155l9-9M167 155l9-9" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
                          <g fill="none" stroke="#7b3f28" strokeWidth="4">
                            <rect x="97" y="142" width="43" height="38" rx="13" />
                            <rect x="160" y="142" width="43" height="38" rx="13" />
                            <path d="M140 155q10-6 20 0M97 156l-15 4M203 156l15 4" />
                          </g>

                          <g fill="#ff8f8f" opacity={happy || mood === "love" ? 0.75 : 0.35}>
                            <ellipse cx="103" cy="190" rx="13" ry="8" />
                            <ellipse cx="197" cy="190" rx="13" ry="8" />
                          </g>
                          <ellipse cx="150" cy="176" rx="6" ry="4.5" fill="#f2ab85" />
                          <ellipse cx="148" cy="174.5" rx="2.5" ry="1.8" fill="#fff" opacity=".7" />
                          <Mouth mood={mood} happy={happy} />
                        </g>
                      </g>
                    </g>
                  </g>
                </g>

                {/* effects */}
                {(mood === "love" || mood === "thumbs" || mood === "listen") &&
                  [[52, 150, 0], [254, 130, 0.8], [236, 180, 1.6]].map(([x, y, delay]) => (
                    <g key={x} transform={`translate(${x} ${y})`}>
                      <g className="mb-float" style={{ animationDelay: `${delay}s` }}>
                        <path d={HEART} fill="#ff729f" transform="scale(1.3)" />
                      </g>
                    </g>
                  ))}
                {mood === "listen" && <path className="mb-beat" d="M20 190h14l7-18 10 34 8-16h13" fill="none" stroke="#ff729f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
                {mood === "dance" && (
                  <g fill="#0b6f99" fontSize="30">
                    <text className="mb-float" x="44" y="170">♪</text>
                    <text className="mb-float" x="248" y="150" style={{ animationDelay: "1s" }}>♫</text>
                  </g>
                )}
                {mood === "sleep" &&
                  [0, 1, 2].map((i) => (
                    <text key={i} className="mb-float" x={224 + i * 16} y={110 - i * 18} fill="#0b6f99" fontSize={18 + i * 6} fontWeight="700" style={{ animationDelay: `${i * 0.6}s` }}>z</text>
                  ))}
              </svg>
            </div>
          </div>
        </Visual>

        {controls && (
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, maxWidth: size + 60 }}>
            {Object.entries(MOODS).map(([key, { label }]) => (
              <button
                key={key}
                type="button"
                aria-pressed={mood === key}
                onClick={() => { dozed.current = false; show(key); }}
                style={{ cursor: "pointer", borderRadius: 999, border: "1.5px solid #14213d", padding: "6px 14px", fontSize: 13, fontWeight: 700, background: mood === key ? "#14213d" : "#fff", color: mood === key ? "#fff" : "#14213d" }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </Paint.Provider>
  );
}
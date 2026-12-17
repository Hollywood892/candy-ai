import { useEffect, useRef, useState } from "react";

// Original, stylized animated Candy. Pure SVG + CSS, so it runs offline on any phone.
// Props: mood (neutral|happy|laugh|love|thinking|surprised|sad|wink|playful|listening),
// talking (bool), size (px), onTap
const BROWS = {
  neutral:   ["M62 92 Q74 86 86 90", "M114 90 Q126 86 138 92"],
  happy:     ["M62 90 Q74 83 86 88", "M114 88 Q126 83 138 90"],
  laugh:     ["M62 88 Q74 80 86 86", "M114 86 Q126 80 138 88"],
  love:      ["M62 90 Q74 84 86 89", "M114 89 Q126 84 138 90"],
  thinking:  ["M62 90 Q74 86 86 92", "M114 86 Q126 80 138 86"],
  surprised: ["M62 84 Q74 76 86 82", "M114 82 Q126 76 138 84"],
  sad:       ["M62 88 Q74 92 86 86", "M114 86 Q126 92 138 88"],
  wink:      ["M62 92 Q74 88 86 92", "M114 87 Q126 81 138 88"],
  playful:   ["M62 88 Q74 82 86 90", "M114 90 Q126 84 138 88"],
  listening: ["M62 90 Q74 84 86 89", "M114 89 Q126 84 138 90"]
};
const MOUTHS = {
  neutral:   "M88 150 Q100 156 112 150",
  happy:     "M84 147 Q100 162 116 147",
  laugh:     "M82 145 Q100 168 118 145 Q100 152 82 145Z",
  love:      "M86 148 Q100 160 114 148",
  thinking:  "M90 152 Q100 150 110 154",
  surprised: "M94 150 Q100 140 106 150 Q100 160 94 150Z",
  sad:       "M86 156 Q100 146 114 156",
  wink:      "M84 148 Q102 160 116 145",
  playful:   "M86 148 Q100 160 114 148",
  listening: "M90 150 Q100 155 110 150"
};

export const MOODS = Object.keys(MOUTHS);

export default function CandyAvatar({ mood = "neutral", talking = false, size = 220, onTap }) {
  const [blink, setBlink] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(0);
  const m = MOUTHS[mood] ? mood : "neutral";
  const timer = useRef();

  // natural random blinking
  useEffect(() => {
    let alive = true;
    const loop = () => {
      timer.current = setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        setTimeout(() => alive && setBlink(false), 140);
        loop();
      }, 2200 + Math.random() * 3200);
    };
    loop();
    return () => { alive = false; clearTimeout(timer.current); };
  }, []);

  // lip-sync while talking
  useEffect(() => {
    if (!talking) { setMouthOpen(0); return; }
    const id = setInterval(() => setMouthOpen(Math.random() < 0.18 ? 0 : 0.35 + Math.random() * 0.65), 95);
    return () => clearInterval(id);
  }, [talking]);

  const eyesClosed = blink || m === "laugh";
  const rightClosed = eyesClosed || m === "wink";
  const heartEyes = m === "love";
  const blush = { love: 0.75, playful: 0.55, happy: 0.35, laugh: 0.5, wink: 0.45 }[m] || 0.18;

  const Eye = ({ cx, closed }) => closed
    ? <path d={`M${cx - 11} 110 Q${cx} ${m === "laugh" ? 102 : 116} ${cx + 11} 110`} stroke="#3a2218" strokeWidth="3" fill="none" strokeLinecap="round" />
    : heartEyes
      ? <path transform={`translate(${cx - 10} 100)`} d="M10 18 C-6 6 2 -4 10 4 C18 -4 26 6 10 18Z" fill="#e0457b" />
      : <g>
          <ellipse cx={cx} cy="110" rx="12" ry={m === "surprised" ? 11 : 9} fill="#fff" />
          <circle cx={cx + (m === "thinking" ? 4 : 0)} cy={m === "thinking" ? 106 : 110} r="7" fill="#6b3f22" />
          <circle cx={cx + (m === "thinking" ? 4 : 0)} cy={m === "thinking" ? 106 : 110} r="3.6" fill="#1c0f08" />
          <circle cx={cx + 2.5 + (m === "thinking" ? 4 : 0)} cy={m === "thinking" ? 103.5 : 107.5} r="2" fill="#fff" />
          <path d={`M${cx - 13} 105 Q${cx} 96 ${cx + 14} 104`} stroke="#1c0f08" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d={`M${cx + 12} 104 l5 -3 M${cx + 9} 101 l3 -4`} stroke="#1c0f08" strokeWidth="1.6" strokeLinecap="round" />
        </g>;

  return (
    <div className={`candy-avatar mood-${m} ${talking ? "is-talking" : ""}`} style={{ width: size, height: size * 1.2 }} onClick={onTap} role="img" aria-label={`Candy looks ${m}`}>
      <svg viewBox="0 0 200 240" width="100%" height="100%">
        <defs>
          <radialGradient id="cGlow" cx="50%" cy="45%" r="55%"><stop offset="0" stopColor="#a675e8" stopOpacity=".45" /><stop offset="1" stopColor="#a675e8" stopOpacity="0" /></radialGradient>
          <linearGradient id="cSkin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2c3a0" /><stop offset="1" stopColor="#dfa37f" /></linearGradient>
          <linearGradient id="cHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a4a2a" /><stop offset="1" stopColor="#4e2c18" /></linearGradient>
          <linearGradient id="cTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9b7be0" /><stop offset="1" stopColor="#6f4fc0" /></linearGradient>
        </defs>
        <circle cx="100" cy="115" r="110" fill="url(#cGlow)" />
        <g className="c-body">
          {/* back hair */}
          <g className="c-hair-back" fill="url(#cHair)">
            <ellipse cx="100" cy="110" rx="72" ry="80" />
            {[[38,150],[30,185],[40,215],[162,150],[170,185],[160,215],[55,200],[145,200]].map(([x,y],i) => <circle key={i} cx={x} cy={y} r="20" />)}
          </g>
          {/* shoulders + purple top */}
          <path d="M38 240 Q42 196 80 188 L120 188 Q158 196 162 240Z" fill="url(#cSkin)" />
          <path d="M44 240 Q48 214 70 210 L130 210 Q152 214 156 240Z" fill="url(#cTop)" />
          <path d="M60 214 Q100 222 140 214" stroke="#c8b2f5" strokeWidth="2" fill="none" opacity=".7" />
          {/* neck */}
          <path d="M88 160 L88 192 Q100 200 112 192 L112 160Z" fill="#e2a982" />
          <g className="c-head">
            <ellipse cx="100" cy="118" rx="46" ry="54" fill="url(#cSkin)" />
            {/* earrings */}
            <circle cx="55" cy="132" r="3" fill="#e9d38a" /><circle cx="145" cy="132" r="3" fill="#e9d38a" />
            <g className="c-brows" stroke="#4a2a18" strokeWidth="3.4" fill="none" strokeLinecap="round">
              <path d={BROWS[m][0]} /><path d={BROWS[m][1]} />
            </g>
            <Eye cx={74} closed={eyesClosed} />
            <Eye cx={126} closed={rightClosed} />
            <ellipse cx="68" cy="134" rx="10" ry="6" fill="#ef7b8f" opacity={blush} />
            <ellipse cx="132" cy="134" rx="10" ry="6" fill="#ef7b8f" opacity={blush} />
            <path d="M100 118 Q97 132 94 136 Q100 139 106 136" stroke="#c98764" strokeWidth="2" fill="none" strokeLinecap="round" />
            {talking && mouthOpen > 0
              ? <g><ellipse cx="100" cy="151" rx={9 + mouthOpen * 3} ry={2 + mouthOpen * 7} fill="#7a2638" /><ellipse cx="100" cy={152 + mouthOpen * 4} rx={5 + mouthOpen * 2} ry={1 + mouthOpen * 2.5} fill="#e66b84" /></g>
              : <path d={MOUTHS[m]} fill={["laugh", "surprised"].includes(m) ? "#7a2638" : "none"} stroke="#c2456a" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}
            {m === "playful" && !talking && <path d="M100 156 q4 7 9 0" fill="#e66b84" />}
            {/* front curls */}
            <g className="c-hair-front" fill="url(#cHair)">
              <path d="M52 104 Q50 48 100 46 Q152 48 150 104 Q143 72 122 64 Q98 76 72 70 Q58 80 52 104Z" />
              {[[51,96],[47,122],[149,96],[153,122],[60,70],[140,70],[80,54],[120,54],[100,50]].map(([x,y],i) => <circle key={i} className="curl" cx={x} cy={y} r="12" />)}
              <path d="M50 120 q-8 26 2 46 q-10 -20 -2 -46Z" /><path d="M150 120 q8 26 -2 46 q10 -20 2 -46Z" />
            </g>
            {m === "thinking" && <g className="c-think"><circle cx="160" cy="70" r="4" fill="#fff" opacity=".7"/><circle cx="170" cy="56" r="6" fill="#fff" opacity=".6"/><circle cx="182" cy="38" r="9" fill="#fff" opacity=".5"/></g>}
            {m === "love" && <g className="c-hearts" fill="#e0457b"><path transform="translate(160 60) scale(.7)" d="M10 18 C-6 6 2 -4 10 4 C18 -4 26 6 10 18Z"/><path transform="translate(26 70) scale(.5)" d="M10 18 C-6 6 2 -4 10 4 C18 -4 26 6 10 18Z"/></g>}
            {m === "sad" && <path d="M134 118 q3 8 0 12 q-3 -4 0 -12Z" fill="#8fd0ff" className="c-tear" />}
          </g>
        </g>
      </svg>
    </div>
  );
}

// Reads Candy's reply out loud and drives lip-sync. Returns a stop() function.
export function speakWithLipSync(text, { onStart, onEnd } = {}) {
  if (!("speechSynthesis" in window)) { onEnd?.(); return () => {}; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[*_#`>]/g, ""));
  const voices = window.speechSynthesis.getVoices();
  const female = voices.find(v => /en/i.test(v.lang) && /(female|samantha|zira|aria|jenny|google us english|victoria|karen)/i.test(v.name)) || voices.find(v => /en-US/i.test(v.lang));
  if (female) u.voice = female;
  u.rate = 1.02; u.pitch = 1.15;
  u.onstart = () => onStart?.();
  u.onend = u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
  return () => { window.speechSynthesis.cancel(); onEnd?.(); };
}

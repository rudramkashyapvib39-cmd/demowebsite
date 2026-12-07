import crypto from "crypto";

function captchaSecret() {
  return process.env.CAPTCHA_SECRET || "motionx-dev-captcha-secret-change-me";
}

const sign = (s) => crypto.createHmac("sha256", captchaSecret()).update(s).digest("hex");

function buildNumericCaptchaSvg(code) {
  const w = 220;
  const h = 68;
  const palette = ["#13134f", "#2b2fa8", "#0e7490", "#3b2f9a", "#1e3a8a"];

  // Distraction noise lines
  let noiseLines = "";
  for (let i = 0; i < 6; i++) {
    const x1 = crypto.randomInt(0, 40);
    const y1 = crypto.randomInt(8, h - 8);
    const cx = crypto.randomInt(60, 160);
    const cy = crypto.randomInt(4, h - 4);
    const x2 = crypto.randomInt(w - 40, w);
    const y2 = crypto.randomInt(8, h - 8);
    const col = palette[i % palette.length];
    noiseLines += `<path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" stroke="${col}" stroke-opacity="0.28" stroke-width="1.6" fill="none"/>`;
  }

  // Distraction noise dots
  let dots = "";
  for (let i = 0; i < 32; i++) {
    const cx = crypto.randomInt(6, w - 6);
    const cy = crypto.randomInt(6, h - 6);
    const r = (1 + crypto.randomInt(0, 20) / 10).toFixed(1);
    dots += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#3b2f9a" fill-opacity="0.24"/>`;
  }

  // Distorted rotated digits
  let digits = "";
  const chars = code.split("");
  chars.forEach((ch, idx) => {
    const x = 24 + idx * 31 + crypto.randomInt(-3, 4);
    const y = 44 + crypto.randomInt(-7, 8);
    const rot = crypto.randomInt(-19, 20);
    const size = crypto.randomInt(26, 33);
    const col = palette[crypto.randomInt(0, palette.length)];
    digits += `<text x="${x}" y="${y}" font-family="Courier New, monospace" font-weight="800" font-size="${size}" fill="${col}" transform="rotate(${rot} ${x} ${y})">${ch}</text>`;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#eef2ff"/>
        <stop offset="50%" stop-color="#e0f7fa"/>
        <stop offset="100%" stop-color="#e4e6fb"/>
      </linearGradient>
    </defs>
    <rect width="${w}" height="${h}" rx="12" fill="url(#bg)"/>
    <path d="M0 22 H${w} M0 46 H${w} M55 0 V${h} M110 0 V${h} M165 0 V${h}" stroke="#94a3b8" stroke-opacity="0.18" stroke-width="1"/>
    ${noiseLines}
    ${dots}
    ${digits}
  </svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

export function newCaptcha() {
  const code = String(crypto.randomInt(100000, 1000000));
  const exp = Date.now() + 5 * 60 * 1000;
  const nonce = crypto.randomBytes(6).toString("hex");
  const payload = `${code}.${exp}.${nonce}`;
  const imageDataUrl = buildNumericCaptchaSvg(code);
  return {
    imageDataUrl,
    token: `${payload}.${sign(payload)}`,
  };
}

export function checkCaptcha(token, answer) {
  const parts = String(token || "").split(".");
  if (parts.length !== 4) return false;
  const [ans, exp, nonce, sig] = parts;
  const expectedSig = sign(`${ans}.${exp}.${nonce}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  return Date.now() < Number(exp) && String(answer || "").trim() === ans;
}

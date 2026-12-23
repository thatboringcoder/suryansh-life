import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f4efe3"/>
  <circle cx="980" cy="120" r="180" fill="#e7dfc6" opacity="0.7"/>
  <circle cx="160" cy="540" r="160" fill="#ead7cf" opacity="0.55"/>
  <g transform="translate(860 315)">
    <circle r="168" fill="#fbf8f1" stroke="#6d6424" stroke-width="4" opacity="0.95"/>
    <ellipse rx="168" ry="58" fill="none" stroke="#6d6424" stroke-width="2" opacity="0.35"/>
    <ellipse rx="58" ry="168" fill="none" stroke="#6d6424" stroke-width="2" opacity="0.28"/>
    <path d="M0-188 V188" stroke="#6b6a62" stroke-width="2" opacity="0.45"/>
    <path d="M0 0 L92 -108" stroke="#9a5a4a" stroke-width="8" stroke-linecap="round"/>
    <circle cx="92" cy="-108" r="12" fill="#9a5a4a"/>
    <text x="0" y="-198" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#2c2a24">|0⟩</text>
    <text x="0" y="222" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#2c2a24">|1⟩</text>
  </g>
  <text x="88" y="250" font-family="Georgia, serif" font-size="84" font-style="italic" fill="#5d5620">Suryansh</text>
  <text x="92" y="318" font-family="ui-sans-serif, system-ui, sans-serif" font-size="28" fill="#4d4b43">Student at KIIT University, Bhubaneswar</text>
  <text x="92" y="362" font-family="ui-sans-serif, system-ui, sans-serif" font-size="24" fill="#6b6a62">Notes on learning, ML, contests, and qubits</text>
</svg>`;

const png = await sharp(Buffer.from(svg)).png().toBuffer();
await writeFile(new URL("../public/og.png", import.meta.url), png);

// world-news-20261129 — main.ts
// Draws a one-page newspaper front page summing up the world news of
// Sunday 29 November 2026 and writes it to $MAKEFUN_OUTPUT_DIR/entry.png
// (or /output/entry.png). Node 22, standard library only, no network.
// The picture is rendered pixel by pixel from a small built-in 5x7
// bitmap font, so the program is fully deterministic: two runs write
// byte-identical PNGs.
//
// Layout (1024 x 1024): navy masthead with the date, a dateline strip,
// then six story panels in a 2 x 3 grid. Each panel carries a coloured
// tag bar, a hand-drawn pictogram, one big figure, a two-line headline
// and a short factual detail. A source line closes the page.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER: RGB = [246, 241, 231];
const INK: RGB = [22, 32, 47];
const NAVY: RGB = [22, 35, 63];
const RED: RGB = [193, 39, 45];
const WHITE: RGB = [255, 255, 255];
const PANEL: RGB = [255, 255, 255];
const MUTED: RGB = [90, 96, 108];
const RULE: RGB = [200, 192, 175];

type RGB = [number, number, number];

// ---------------------------------------------------------------- canvas
const buf = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  buf[i * 3] = PAPER[0];
  buf[i * 3 + 1] = PAPER[1];
  buf[i * 3 + 2] = PAPER[2];
}

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  buf[o] = c[0];
  buf[o + 1] = c[1];
  buf[o + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) px(i, j, c);
  }
}

function hline(x0: number, x1: number, y: number, c: RGB): void {
  for (let x = x0; x <= x1; x++) px(x, y, c);
}

function vline(x: number, y0: number, y1: number, c: RGB): void {
  for (let y = y0; y <= y1; y++) px(x, y, c);
}

// Bresenham line.
function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) px(cx + x, cy + y, c);
  }
}

function ring(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a += 2) {
    const t = (a * Math.PI) / 180;
    px(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
    px(Math.round(cx + (r - 1) * Math.cos(t)), Math.round(cy + (r - 1) * Math.sin(t)), c);
  }
}

// Filled triangle (scanline fill between the two edges).
function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: Array<[number, number, number, number]> = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(Math.round(ax + ((y - ay) * (bx - ax)) / (by - ay)));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.min(...xs);
      const hi = Math.max(...xs);
      hline(lo, hi, y, c);
    }
  }
}

// ------------------------------------------------------------- bitmap font
// A 5x7 pixel font, one row per string, "#" = ink. Only the glyphs the
// page needs: capitals, digits and common punctuation.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
};

function glyph(ch: string): string[] {
  return FONT[ch] ?? FONT[" "];
}

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let ci = 0; ci < up.length; ci++) {
    const g = glyph(up[ci]);
    const ox = x + ci * 6 * scale;
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") {
          rect(ox + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
  }
}

function drawTextCentered(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}

// Greedy word wrap: returns lines that fit maxWidth pixels at scale.
function wrap(s: string, scale: number, maxWidth: number, maxLines: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur === "" ? w : cur + " " + w;
    if (textWidth(trial, scale) <= maxWidth || cur === "") {
      cur = trial;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines.slice(0, maxLines);
}

// ---------------------------------------------------------------- pictograms
// Each draws a simple flat icon inside a 88 x 88 box at (x, y).
function iconBuilding(x: number, y: number, c: RGB): void {
  triangle(x + 8, y + 30, x + 44, y + 8, x + 80, y + 30, c);
  rect(x + 12, y + 32, 64, 6, c);
  for (const cx of [18, 33, 48, 63]) rect(x + cx, y + 40, 7, 30, c);
  rect(x + 8, y + 72, 72, 6, c);
}

function iconBallot(x: number, y: number, c: RGB): void {
  rect(x + 22, y + 6, 44, 26, c);
  line(x + 30, y + 22, x + 40, y + 30, WHITE);
  line(x + 40, y + 30, x + 58, y + 12, WHITE);
  rect(x + 12, y + 36, 64, 42, c);
  rect(x + 34, y + 40, 20, 4, WHITE);
}

function iconFlag(x: number, y: number, c: RGB): void {
  vline(x + 16, y + 6, y + 80, c);
  rect(x + 16, y + 6, 4, 4, c);
  rect(x + 20, y + 8, 52, 16, RED);
  rect(x + 20, y + 24, 52, 16, [255, 205, 0]);
  rect(x + 20, y + 40, 52, 16, RED);
}

function iconQuake(x: number, y: number, c: RGB): void {
  line(x + 6, y + 44, x + 22, y + 44, c);
  line(x + 22, y + 44, x + 32, y + 24, c);
  line(x + 32, y + 24, x + 42, y + 62, c);
  line(x + 42, y + 62, x + 52, y + 30, c);
  line(x + 52, y + 30, x + 62, y + 52, c);
  line(x + 62, y + 52, x + 82, y + 44, c);
  line(x + 14, y + 70, x + 30, y + 70, c);
  line(x + 58, y + 70, x + 74, y + 70, c);
}

function iconDrone(x: number, y: number, c: RGB): void {
  rect(x + 34, y + 34, 20, 20, c);
  line(x + 14, y + 20, x + 36, y + 38, c);
  line(x + 74, y + 20, x + 52, y + 38, c);
  line(x + 14, y + 68, x + 36, y + 50, c);
  line(x + 74, y + 68, x + 52, y + 50, c);
  for (const [cx, cy] of [
    [14, 18],
    [74, 18],
    [14, 70],
    [74, 70],
  ] as const) {
    ring(x + cx, y + cy, 9, c);
  }
}

function iconChart(x: number, y: number, c: RGB): void {
  rect(x + 12, y + 56, 14, 22, c);
  rect(x + 34, y + 42, 14, 36, c);
  rect(x + 56, y + 26, 14, 52, c);
  line(x + 10, y + 24, x + 32, y + 38, RED);
  line(x + 32, y + 38, x + 52, y + 18, RED);
  line(x + 52, y + 18, x + 76, y + 12, RED);
  line(x + 68, y + 12, x + 76, y + 12, RED);
  line(x + 76, y + 12, x + 76, y + 20, RED);
}

// ------------------------------------------------------------------- stories
interface Story {
  tag: string;
  accent: RGB;
  tint: RGB;
  icon: (x: number, y: number, c: RGB) => void;
  stat: string;
  statLabel: string;
  headline: string;
  detail: string;
}

const STORIES: Story[] = [
  {
    tag: "JERUSALEM",
    accent: [29, 78, 216],
    tint: [219, 234, 254],
    icon: iconBuilding,
    stat: "UNITY DEAL",
    statLabel: "NETANYAHU STEPS ASIDE",
    headline: "NETANYAHU OFFERS UNITY DEAL, RIVAL TO LEAD FIRST",
    detail:
      "The PM says he will step aside so rival Gadi Eisenkot leads a unity government; talks set for today.",
  },
  {
    tag: "TAIPEI",
    accent: [15, 118, 110],
    tint: [204, 251, 241],
    icon: iconBallot,
    stat: "VOTE DAY",
    statLabel: "A TEST BEFORE BIG RACES",
    headline: "TAIWAN VOTES IN WARM-UP POLL BEFORE KEY RACES",
    detail:
      "Voters cast ballots in a closely watched vote, a test of sentiment before bigger elections.",
  },
  {
    tag: "MADRID",
    accent: [185, 28, 28],
    tint: [254, 226, 226],
    icon: iconFlag,
    stat: "SINCE 1975",
    statLabel: "FIRST TIME SINCE FRANCO",
    headline: "FAR RIGHT SET TO ENTER GOVERNMENT IN SPAIN",
    detail:
      "Spain votes with the far right poised to join government for the first time since the Franco era ended.",
  },
  {
    tag: "CALIFORNIA",
    accent: [180, 83, 9],
    tint: [254, 243, 199],
    icon: iconQuake,
    stat: "M5.0",
    statLabel: "40+ AFTERSHOCKS",
    headline: "MAGNITUDE 5 QUAKE SHAKES LOS ANGELES",
    detail:
      "The quake rattles Southern California with 40+ aftershocks; a pilot is told to abort landing at LAX.",
  },
  {
    tag: "KUWAIT",
    accent: [51, 65, 85],
    tint: [226, 232, 240],
    icon: iconDrone,
    stat: "2 KILLED",
    statLabel: "DRONE STRIKE",
    headline: "DRONE ATTACK KILLS TWO ITALIANS IN KUWAIT",
    detail:
      "Two Italians are killed in a drone attack in Kuwait, one of the most widely reported stories of the day.",
  },
  {
    tag: "NEW YORK",
    accent: [21, 128, 61],
    tint: [220, 252, 231],
    icon: iconChart,
    stat: "$13.1BN",
    statLabel: "UP 11% ON LAST YEAR",
    headline: "BLACK FRIDAY SALES HIT RECORD $13.1 BILLION",
    detail:
      "US online spending jumps 11% on Black Friday to a record $13.1 billion, Adobe Analytics reports.",
  },
];

// ------------------------------------------------------------------- drawing
// Masthead.
rect(0, 0, W, 150, NAVY);
drawTextCentered(W / 2, 20, "MAKE.FUN - WORLD NEWS IN ONE IMAGE", 2, [180, 195, 220]);
drawTextCentered(W / 2, 50, "THE WORLD IN ONE DAY", 6, WHITE);
drawTextCentered(W / 2, 108, "SUNDAY, 29 NOVEMBER 2026", 3, [255, 205, 0]);
rect(0, 150, W, 6, RED);

// Dateline strip.
drawTextCentered(
  W / 2,
  166,
  "SIX STORIES THAT DEFINED THE DAY",
  2,
  MUTED,
);

// Story panels, 2 columns x 3 rows.
const PANEL_W = 484;
const PANEL_H = 256;
const GX = 20;
const GY = 196;
const GAPX = 16;
const GAPY = 14;

STORIES.forEach((s, i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const x = GX + col * (PANEL_W + GAPX);
  const y = GY + row * (PANEL_H + GAPY);

  rect(x, y, PANEL_W, PANEL_H, PANEL);
  rect(x, y, PANEL_W, 2, s.accent);
  rect(x, y + PANEL_H - 2, PANEL_W, 2, s.accent);
  vline(x, y, y + PANEL_H - 1, s.accent);
  vline(x + PANEL_W - 1, y, y + PANEL_H - 1, s.accent);

  // Tag bar.
  rect(x, y, PANEL_W, 34, s.accent);
  drawText(x + 14, y + 10, s.tag, 2, WHITE);
  drawText(x + PANEL_W - 14 - textWidth("29 NOV 2026", 2), y + 10, "29 NOV 2026", 2, [255, 255, 255]);

  // Pictogram box + big figure beside it.
  const ix = x + 16;
  const iy = y + 48;
  rect(ix, iy, 88, 88, s.tint);
  rect(ix, iy, 88, 2, s.accent);
  rect(ix, iy + 86, 88, 2, s.accent);
  vline(ix, iy, iy + 87, s.accent);
  vline(ix + 87, iy, iy + 87, s.accent);
  s.icon(ix, iy, s.accent);

  const sx = ix + 104;
  drawText(sx, iy + 8, s.stat, 4, s.accent);
  drawText(sx, iy + 44, s.statLabel, 2, MUTED);
  hline(sx, sx + textWidth(s.statLabel, 2), iy + 66, RULE);

  // Headline, two lines max.
  const headLines = wrap(s.headline, 3, PANEL_W - 32, 2);
  headLines.forEach((ln, li) => drawText(x + 16, y + 152 + li * 24, ln, 3, INK));

  // Detail, three lines max.
  const detLines = wrap(s.detail, 2, PANEL_W - 32, 3);
  detLines.forEach((ln, li) => drawText(x + 16, y + 206 + li * 15, ln, 2, MUTED));
});

// Footer source line.
drawTextCentered(
  W / 2,
  1004,
  "SOURCES: REUTERS - BBC - AP - THE GUARDIAN - STORIES OF 29 NOVEMBER 2026",
  2,
  MUTED,
);

// --------------------------------------------------------------- PNG encode
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcData = new Uint8Array(4 + data.length);
  crcData.set(out.subarray(4, 8 + data.length));
  dv.setUint32(8 + data.length, crc32(crcData));
  return out;
}

function encodePng(): Uint8Array {
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W);
  dv.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });

  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((n, p) => n + p.length, 0);
  const png = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    png.set(p, off);
    off += p.length;
  }
  return png;
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const png = encodePng();
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote ${join(outDir, "entry.png")} (${png.length} bytes, ${W}x${H})`);

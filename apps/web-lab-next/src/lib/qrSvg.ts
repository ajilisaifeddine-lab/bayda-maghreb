const ECC_L_SPEC: ReadonlyArray<readonly [number, number]> = [
  [7, 1], [10, 1], [15, 1], [20, 1], [26, 1],
  [18, 2], [20, 2], [24, 2], [30, 2], [18, 4],
  [20, 4], [24, 4], [26, 4], [30, 4], [22, 6],
  [24, 6], [28, 6], [30, 6], [28, 7], [28, 8]
];

export interface QrMatrixResult { version: number; size: number; modules: boolean[][]; path: string; viewSize: number; }
export interface QrSvgOptions { sizePx?: number; marginModules?: number; darkColor?: string; lightColor?: string; label?: string; }

function getRawDataModules(ver: number): number {
  let res = (16 * ver + 128) * ver + 64;
  if (ver >= 2) { const na = Math.floor(ver / 7) + 2; res -= (25 * na - 10) * na - 55; if (ver >= 7) res -= 36; }
  return res;
}
function getDataCodewords(ver: number): number {
  const [ecPerBlock, blocks] = ECC_L_SPEC[ver - 1];
  return Math.floor(getRawDataModules(ver) / 8) - ecPerBlock * blocks;
}
function getAlignmentPositions(ver: number): number[] {
  if (ver === 1) return [];
  const na = Math.floor(ver / 7) + 2;
  const step = Math.floor((ver * 4 + na * 2 + 1) / (na * 2 - 2)) * 2;
  const res = [6]; const last = ver * 4 + 10;
  for (let i = na - 1; i >= 1; i -= 1) res.splice(1, 0, last - (na - 1 - i) * step);
  return res;
}
function gfMul(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i -= 1) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
  return z;
}
function rsDivisor(deg: number): number[] {
  const res = new Array<number>(deg).fill(0); res[deg - 1] = 1; let root = 1;
  for (let i = 0; i < deg; i += 1) {
    for (let j = 0; j < deg; j += 1) { res[j] = gfMul(res[j], root); if (j + 1 < deg) res[j] ^= res[j + 1]; }
    root = gfMul(root, 0x02);
  }
  return res;
}
function rsRemainder(data: number[], div: number[]): number[] {
  const res = new Array<number>(div.length).fill(0);
  for (const b of data) {
    const factor = b ^ (res.shift() ?? 0); res.push(0);
    for (let i = 0; i < div.length; i += 1) res[i] ^= gfMul(div[i], factor);
  }
  return res;
}
function appendBits(val: number, len: number, out: number[]): void { for (let i = len - 1; i >= 0; i -= 1) out.push((val >>> i) & 1); }

function encodeDataCodewords(bytes: Uint8Array, ver: number): number[] {
  const dataCap = getDataCodewords(ver); const ccBits = ver <= 9 ? 8 : 16; const bits: number[] = [];
  appendBits(0b0100, 4, bits); appendBits(bytes.length, ccBits, bits);
  for (const b of bytes) appendBits(b, 8, bits);
  const capBits = dataCap * 8; const term = Math.min(4, capBits - bits.length);
  for (let i = 0; i < term; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  for (let pad = 0xec; bits.length < capBits; pad ^= 0xec ^ 0x11) appendBits(pad, 8, bits);
  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let cw = 0; for (let b = 0; b < 8; b += 1) cw = (cw << 1) | bits[i + b]; codewords.push(cw);
  }
  return codewords;
}

function addEccAndInterleave(data: number[], ver: number): number[] {
  const [ecLen, numBlocks] = ECC_L_SPEC[ver - 1];
  const rawCodewords = Math.floor(getRawDataModules(ver) / 8);
  const numShort = numBlocks - (rawCodewords % numBlocks);
  const shortLen = Math.floor(rawCodewords / numBlocks);
  const maxDatLen = shortLen - ecLen + (numShort === numBlocks ? 0 : 1);
  const rsDiv = rsDivisor(ecLen);
  const dataBlocks: number[][] = []; const eccBlocks: number[][] = [];
  let k = 0;
  for (let i = 0; i < numBlocks; i += 1) {
    const datLen = shortLen - ecLen + (i < numShort ? 0 : 1);
    const dat = data.slice(k, k + datLen); k += datLen;
    dataBlocks.push(dat); eccBlocks.push(rsRemainder(dat, rsDiv));
  }
  const out: number[] = [];
  for (let i = 0; i < maxDatLen; i += 1) { for (let j = 0; j < numBlocks; j += 1) { if (i < dataBlocks[j].length) out.push(dataBlocks[j][i]); } }
  for (let i = 0; i < ecLen; i += 1) { for (let j = 0; j < numBlocks; j += 1) out.push(eccBlocks[j][i]); }
  return out;
}

function setFormatBits(modules: boolean[][], mask: number, isFn?: boolean[][]): void {
  const size = modules.length; const data = (1 << 3) | mask; let rem = data;
  for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;
  const put = (r: number, c: number, v: boolean) => { modules[r][c] = v; if (isFn) isFn[r][c] = true; };
  for (let i = 0; i <= 5; i += 1) put(8, i, ((bits >>> i) & 1) !== 0);
  put(8, 7, ((bits >>> 6) & 1) !== 0); put(8, 8, ((bits >>> 7) & 1) !== 0); put(7, 8, ((bits >>> 8) & 1) !== 0);
  for (let i = 9; i < 15; i += 1) put(14 - i, 8, ((bits >>> i) & 1) !== 0);
  for (let i = 0; i < 8; i += 1) put(size - 1 - i, 8, ((bits >>> i) & 1) !== 0);
  for (let i = 8; i < 15; i += 1) put(8, size - 15 + i, ((bits >>> i) & 1) !== 0);
  put(size - 8, 8, true);
}

function setupGrid(ver: number): { modules: boolean[][]; isFn: boolean[][]; size: number } {
  const size = ver * 4 + 17;
  const modules = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const isFn = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const setFn = (r: number, c: number, dark: boolean) => { modules[r][c] = dark; isFn[r][c] = true; };
  for (let i = 0; i < size; i += 1) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
  const drawFinder = (row: number, col: number) => {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const rr = row + dy; const cc = col + dx;
        if (rr >= 0 && rr < size && cc >= 0 && cc < size) setFn(rr, cc, Math.max(Math.abs(dx), Math.abs(dy)) !== 2 && Math.max(Math.abs(dx), Math.abs(dy)) !== 4);
      }
    }
  };
  drawFinder(3, 3); drawFinder(3, size - 4); drawFinder(size - 4, 3);
  const align = getAlignmentPositions(ver);
  for (let i = 0; i < align.length; i += 1) {
    for (let j = 0; j < align.length; j += 1) {
      if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy += 1) { for (let dx = -2; dx <= 2; dx += 1) setFn(align[i] + dy, align[j] + dx, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
    }
  }
  setFormatBits(modules, 0, isFn);
  if (ver >= 7) {
    let rem = ver; for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (ver << 12) | rem;
    for (let i = 0; i < 18; i += 1) { const bit = ((bits >>> i) & 1) !== 0; const a = Math.floor(i / 3); const b = (i % 3) + size - 11; setFn(a, b, bit); setFn(b, a, bit); }
  }
  return { modules, isFn, size };
}

function applyMask(modules: boolean[][], isFn: boolean[][], mask: number): void {
  const s = modules.length;
  for (let r = 0; r < s; r += 1) {
    for (let c = 0; c < s; c += 1) {
      if (isFn[r][c]) continue;
      let inv: boolean;
      if (mask === 0) inv = (r + c) % 2 === 0;
      else if (mask === 1) inv = r % 2 === 0;
      else if (mask === 2) inv = c % 3 === 0;
      else if (mask === 3) inv = (r + c) % 3 === 0;
      else if (mask === 4) inv = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      else if (mask === 5) inv = ((r * c) % 2) + ((r * c) % 3) === 0;
      else if (mask === 6) inv = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      else inv = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      if (inv) modules[r][c] = modules[r][c] === false;
    }
  }
}

function computePenalty(modules: boolean[][]): number {
  const s = modules.length; let penalty = 0; let darkTotal = 0;
  const pA = [false, false, false, false, true, false, true, true, true, false, true];
  const pB = [true, false, true, true, true, false, true, false, false, false, false];
  for (let axis = 0; axis < 2; axis += 1) {
    for (let r = 0; r < s; r += 1) {
      let runColor = false; let runLen = 0;
      for (let c = 0; c < s; c += 1) {
        const val = axis === 0 ? modules[r][c] : modules[c][r];
        if (axis === 0 && val) darkTotal += 1;
        if (val === runColor) { runLen += 1; if (runLen === 5) penalty += 3; else if (runLen > 5) penalty += 1; }
        else { runColor = val; runLen = 1; }
        if (c + 11 <= s) {
          let mA = true; let mB = true;
          for (let k = 0; k < 11; k += 1) {
            const v = axis === 0 ? modules[r][c + k] : modules[c + k][r];
            if (v !== pA[k]) mA = false;
            if (v !== pB[k]) mB = false;
          }
          if (mA || mB) penalty += 40;
        }
      }
    }
  }
  for (let r = 0; r < s - 1; r += 1) {
    for (let c = 0; c < s - 1; c += 1) {
      const m = modules[r][c];
      if (m === modules[r][c + 1] && m === modules[r + 1][c] && m === modules[r + 1][c + 1]) penalty += 3;
    }
  }
  return penalty + Math.floor(Math.abs(darkTotal * 20 - 10 * s * s) / (s * s)) * 10;
}

export function encodeQrMatrix(text: string, marginModules = 4): QrMatrixResult {
  const bytes = new TextEncoder().encode(text); let ver = 0;
  for (let v = 1; v <= 20; v += 1) {
    const capBytes = Math.floor((getDataCodewords(v) * 8 - 4 - (v <= 9 ? 8 : 16)) / 8);
    if (bytes.length <= capBytes) { ver = v; break; }
  }
  if (ver === 0) throw new Error("QR payload exceeds Version 20 capacity");
  const allCodewords = addEccAndInterleave(encodeDataCodewords(bytes, ver), ver);
  const { modules, isFn, size } = setupGrid(ver);
  let bitIdx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      for (let j = 0; j < 2; j += 1) {
        const col = right - j; const upward = ((right + 1) & 2) === 0; const row = upward ? size - 1 - vert : vert;
        if (isFn[row][col] === false && bitIdx < allCodewords.length * 8) {
          modules[row][col] = ((allCodewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0; bitIdx += 1;
        }
      }
    }
  }
  let bestMask = 0; let minPenalty = Infinity;
  for (let m = 0; m < 8; m += 1) {
    applyMask(modules, isFn, m); setFormatBits(modules, m);
    const p = computePenalty(modules); if (p < minPenalty) { minPenalty = p; bestMask = m; }
    applyMask(modules, isFn, m);
  }
  applyMask(modules, isFn, bestMask); setFormatBits(modules, bestMask);
  const parts: string[] = [];
  for (let r = 0; r < size; r += 1) { for (let c = 0; c < size; c += 1) { if (modules[r][c]) parts.push("M" + (c + marginModules) + "," + (r + marginModules) + "h1v1h-1z"); } }
  return { version: ver, size, modules, path: parts.join(""), viewSize: size + marginModules * 2 };
}

function escapeAttr(val: string): string { return val.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

export function renderQrSvg(text: string, opts: QrSvgOptions = {}): { svg: string; version: number; size: number } {
  const sizePx = opts.sizePx ?? 220; const margin = opts.marginModules ?? 4;
  const dark = opts.darkColor ?? "rgb(15,23,42)"; const light = opts.lightColor ?? "rgb(255,255,255)";
  const label = escapeAttr(opts.label ?? "Classroom QR Code"); const qr = encodeQrMatrix(text, margin);
  const svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 " + qr.viewSize + " " + qr.viewSize + "\" width=\"" + sizePx + "\" height=\"" + sizePx + "\" shape-rendering=\"crispEdges\" role=\"img\" aria-label=\"" + label + "\"><rect width=\"" + qr.viewSize + "\" height=\"" + qr.viewSize + "\" fill=\"" + escapeAttr(light) + "\" /><path d=\"" + qr.path + "\" fill=\"" + escapeAttr(dark) + "\" /></svg>";
  return { svg, version: qr.version, size: qr.size };
}

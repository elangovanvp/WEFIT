// A small QR code writer (byte mode, level L, up to 106 letters), so a laptop can hand WEFIT over to a phone without any outside service.
const DATA = [0, 19, 34, 55, 80, 108], CHECK = [0, 7, 10, 15, 20, 26]; // code words for versions 1 to 5
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x & 128 ? (x << 1) ^ 0x11d : x << 1; }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** Reed-Solomon check words, so the code still reads with a little dirt on it. */
function check(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const next = new Array(g.length + 1).fill(0); g.forEach((c, k) => { next[k] ^= c; next[k + 1] ^= mul(c, EXP[i]); }); g = next; }
  const left = [...data, ...new Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = left[i]; if (f) g.forEach((c, k) => { left[i + k] ^= mul(c, f); }); }
  return left.slice(data.length);
}

/** Rows of true (dark) and false, or null when the text is too long. */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], v = DATA.findIndex((d) => d >= bytes.length + 2);
  if (v < 1) return null;
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map((b) => b.toString(2).padStart(8, '0')).join('');
  bits = bits.padEnd(Math.min(DATA[v] * 8, bits.length + 4), '0'); bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
  const words = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let i = 0; words.length < DATA[v]; i++) words.push(i % 2 ? 17 : 236);
  const stream = [...words, ...check(words, CHECK[v])].map((b) => b.toString(2).padStart(8, '0')).join('');

  const n = 17 + 4 * v, m = Array.from({ length: n }, () => new Array(n).fill(null)), put = (r, c, on) => { if (r >= 0 && c >= 0 && r < n && c < n) m[r][c] = !!on; };
  for (const [R, C] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) {
    const edge = Math.max(Math.abs(r - 3), Math.abs(c - 3));
    put(R + r, C + c, edge !== 2 && edge !== 4);
  }
  if (v > 1) for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) put(n - 7 + r, n - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < n - 8; i++) { m[6][i] = i % 2 === 0; m[i][6] = i % 2 === 0; }
  const format = '111011111000100'; // level L, mask 0
  for (let i = 0; i < 15; i++) {
    const on = format[i] === '1';
    if (i < 6) put(8, i, on); else if (i < 8) put(8, i + 1, on); else if (i === 8) put(7, 8, on); else put(14 - i, 8, on);
    if (i < 7) put(n - 1 - i, 8, on); else put(8, n - 15 + i, on);
  }
  put(n - 8, 8, true);
  let k = 0;
  for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) {
    if (c === 6) c--;
    for (let i = 0; i < n; i++) for (const x of [c, c - 1]) { const r = up ? n - 1 - i : i; if (m[r][x] === null) m[r][x] = (stream[k++] === '1') !== ((r + x) % 2 === 0); }
  }
  return m;
}
/** The same as one drawing, with the quiet border that cameras need. */
export function qrSvg(text) {
  const m = qr(text);
  if (!m) return '';
  const n = m.length + 8, d = m.map((row, r) => row.map((on, c) => (on ? `M${c + 4} ${r + 4}h1v1h-1z` : '')).join('')).join('');
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" aria-hidden="true" shape-rendering="crispEdges"><path d="M0 0h${n}v${n}h-${n}z" fill="#fffaf0"/><path d="${d}" fill="#150b36"/></svg>`;
}

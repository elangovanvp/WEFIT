// Tara's face is painted, not modelled: eyes, lids, brows and mouth on one canvas wrapped on the head.
// It is only repainted when an expression visibly changes.
export const SKIN = '#cc8f68';

const S = 512, SPAN = 2.4; // the canvas covers 2.4 head units, centred on the head
export const FACE_SPAN = SPAN;
const EYE_DX = 96, EYE_Y = 290, RX = 41, RY = 52, MOUTH_Y = 381;
const INK = '#2b1516', BROW = '#3b2020';

// gaze x, gaze y, lid, happy, wink, mouth open, smile, round, brow lift, brow tilt, brow skew, mouth skew
export const FACE = ['gx', 'gy', 'lid', 'happy', 'wink', 'open', 'smile', 'round', 'brow', 'tilt', 'skew', 'smirk'];
const STEP = [12, 12, 10, 2, 2, 16, 8, 6, 6, 6, 4, 4];

export function createFace() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const g = canvas.getContext('2d');
  const seen = new Int16Array(FACE.length).fill(999);

  function eye(cx, cy, side, lid, happy, gx, gy) {
    g.save(); g.translate(cx, cy); g.scale(1.14, 1.14); g.translate(-cx, -cy);
    lidded(cx, cy, side, lid, happy, gx, gy);
    g.restore();
  }

  function lidded(cx, cy, side, lid, happy, gx, gy) {
    g.lineCap = 'round';
    g.strokeStyle = INK;
    if (happy) { // closed, smiling: ^ ^
      g.lineWidth = 13;
      g.beginPath(); g.moveTo(cx - 37, cy + 12); g.quadraticCurveTo(cx, cy - 36, cx + 37, cy + 12); g.stroke();
      g.lineWidth = 8;
      g.beginPath(); g.moveTo(cx + side * 37, cy + 12); g.lineTo(cx + side * 49, cy + 8); g.stroke();
      return;
    }
    if (lid > 0.86) { // shut: a soft downward arc
      g.lineWidth = 11;
      g.beginPath(); g.moveTo(cx - 38, cy + 8); g.quadraticCurveTo(cx, cy + 34, cx + 38, cy + 8); g.stroke();
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(cx + side * 37, cy + 10); g.lineTo(cx + side * 50, cy + 17);
      g.moveTo(cx + side * 27, cy + 18); g.lineTo(cx + side * 35, cy + 29);
      g.stroke();
      return;
    }
    const top = cy - RY + lid * RY * 1.75; // where the upper lid has come down to
    g.save();
    g.beginPath(); g.rect(cx - RX - 8, top, RX * 2 + 16, cy + RY + 8 - top); g.clip();
    g.beginPath(); g.ellipse(cx, cy, RX, RY, 0, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#fbf3ee'; g.fillRect(cx - RX, cy - RY, RX * 2, RY * 2);
    const ix = cx - side * 2 + gx * 8, iy = cy + 3 - gy * 7;
    const iris = g.createLinearGradient(0, iy - 46, 0, iy + 46);
    iris.addColorStop(0, '#170a0b'); iris.addColorStop(0.48, '#35170f'); iris.addColorStop(0.8, '#7a4024'); iris.addColorStop(1, '#b4703c');
    g.fillStyle = iris;
    g.beginPath(); g.ellipse(ix, iy, 35, 46, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#12070a';
    g.beginPath(); g.ellipse(ix, iy - 3, 18, 24, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,196,140,0.55)'; // the warm light pooled at the bottom of the iris
    g.beginPath(); g.ellipse(ix + 2, iy + 29, 20, 10, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ix - 12, iy - 18, 13, 15, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(ix + 14, iy + 15, 6.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(70,25,35,0.22)'; // shadow cast by the lid
    g.beginPath(); g.ellipse(cx, top - 2, RX + 8, 17, 0, 0, Math.PI * 2); g.fill();
    g.restore();

    // the upper lash line follows the lid, with a small flick at the outer corner
    const k = Math.max(-0.96, Math.min(0.5, (top - cy) / RY));
    const half = RX * Math.sqrt(1 - Math.min(k, 0) ** 2);
    const y = Math.max(top, cy - RY * 0.42);
    const peak = Math.max(top, cy - RY) - 3;
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(cx - Math.max(half, RX * 0.93), y + 4);
    g.bezierCurveTo(cx - RX * 0.66, peak, cx + RX * 0.66, peak, cx + Math.max(half, RX * 0.93), y + 4);
    g.stroke();
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(cx + side * RX * 0.9, y + 3); g.quadraticCurveTo(cx + side * (RX + 8), y - 1, cx + side * (RX + 13), y - 10); g.stroke();
    g.lineWidth = 4; g.strokeStyle = 'rgba(80,35,30,0.45)';
    g.beginPath(); g.ellipse(cx, cy + 1, RX - 3, RY - 1, 0, Math.PI * 0.3, Math.PI * 0.7); g.stroke();
  }

  function brow(cx, side, lift, tilt, skew) {
    const up = lift * 13 + (side < 0 ? skew * 15 : -skew * 3);
    const y = EYE_Y - RY - 31 - up;
    const inner = cx - side * 26, outer = cx + side * 33;
    g.strokeStyle = BROW; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(inner, y + 4 - tilt * 17);
    g.quadraticCurveTo(cx + side * 6, y - 9 + Math.abs(tilt) * 4, outer, y + 5 + tilt * 6);
    g.stroke();
  }

  function mouth(open, smile, round, smirk) {
    const cx = S / 2 + smirk * 12, cy = MOUTH_Y;
    g.save(); g.translate(cx, cy); g.scale(1.18, 1.18); g.translate(-cx, -cy);
    lips(cx, cy, open, smile, round, smirk);
    g.restore();
  }

  function lips(cx, cy, open, smile, round, smirk) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#5c2426';
    if (open < 0.09) {
      const w = 29 + Math.max(0, smile) * 9 - Math.abs(smirk) * 8;
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(cx - w, cy - smile * 8 + smirk * 5);
      g.bezierCurveTo(cx - w * 0.45, cy + smile * 17, cx + w * 0.45, cy + smile * 17, cx + w, cy - smile * 8 - smirk * 7);
      g.stroke();
      return;
    }
    const w = (38 - round * 20) * (0.82 + Math.max(0, smile) * 0.22), h = 11 + open * 44;
    const corner = cy - Math.max(0, smile) * 8 * (1 - round) - round * h * 0.2;
    const shape = () => {
      g.beginPath();
      g.moveTo(cx - w, corner);
      g.bezierCurveTo(cx - w * 0.55, corner + 4 - round * h * 0.55, cx + w * 0.55, corner + 4 - round * h * 0.55, cx + w, corner);
      g.bezierCurveTo(cx + w * (0.9 + round * 0.2), corner + h * 1.12, cx - w * (0.9 + round * 0.2), corner + h * 1.12, cx - w, corner);
      g.closePath();
    };
    shape(); g.fillStyle = '#6a1f2b'; g.fill();
    g.save(); shape(); g.clip();
    g.fillStyle = '#ee7b80';
    g.beginPath(); g.ellipse(cx, corner + h * 0.9, w * 0.74, h * 0.4, 0, 0, Math.PI * 2); g.fill();
    if (round < 0.5 && smile > 0.4 && open > 0.25) { g.fillStyle = '#fdf6ee'; g.fillRect(cx - w, corner - 14, w * 2, 22); }
    g.restore();
    shape(); g.lineWidth = 6; g.stroke();
  }

  function paint(v) {
    const [gx, gy, lid, happy, wink, open, smile, round, lift, tilt, skew, smirk] = v;
    g.fillStyle = SKIN; g.fillRect(0, 0, S, S);
    for (const side of [-1, 1]) {
      const cx = S / 2 + side * 146, cy = 348;
      const blush = g.createRadialGradient(cx, cy, 4, cx, cy, 62);
      blush.addColorStop(0, 'rgba(240,94,96,0.55)'); blush.addColorStop(0.55, 'rgba(240,94,96,0.26)'); blush.addColorStop(1, 'rgba(240,94,96,0)');
      g.save(); g.translate(cx, cy); g.scale(1, 0.68); g.translate(-cx, -cy);
      g.fillStyle = blush; g.beginPath(); g.arc(cx, cy, 62, 0, Math.PI * 2); g.fill(); g.restore();
      g.strokeStyle = 'rgba(196,70,70,0.45)'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath();
      for (let i = -1; i <= 1; i++) { g.moveTo(cx + i * 15 + 4, cy - 9); g.lineTo(cx + i * 15 - 4, cy + 7); }
      g.stroke();
    }
    // nose: just a little shade and a catch of light
    g.strokeStyle = 'rgba(128,66,44,0.55)'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(S / 2 - 8, 335); g.quadraticCurveTo(S / 2, 342, S / 2 + 8, 335); g.stroke();
    g.fillStyle = 'rgba(255,226,205,0.5)';
    g.beginPath(); g.ellipse(S / 2 - 5, 324, 6, 4, 0, 0, Math.PI * 2); g.fill();

    eye(S / 2 - EYE_DX, EYE_Y, -1, lid, happy > 0.5, gx, gy);
    eye(S / 2 + EYE_DX, EYE_Y, 1, lid, happy > 0.5 || wink > 0.5, gx, gy);
    brow(S / 2 - EYE_DX, -1, lift, tilt, skew);
    brow(S / 2 + EYE_DX, 1, lift, tilt, skew);
    mouth(open, smile, round, smirk);
  }

  return {
    canvas,
    /** Repaints if any value moved by a visible step. Returns true when it did. */
    draw(v) {
      let changed = false;
      for (let i = 0; i < seen.length; i++) {
        const q = Math.round(v[i] * STEP[i]);
        if (q !== seen[i]) { seen[i] = q; changed = true; }
      }
      if (changed) paint(v);
      return changed;
    },
  };
}

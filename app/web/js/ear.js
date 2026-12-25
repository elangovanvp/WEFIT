// The live line to Saaras, through our own server. Every answer also works without it.
export class Ear {
  constructor(lang, { onStatus = () => {} } = {}) {
    Object.assign(this, { lang, onStatus });
    this.waiting = new Map(); this.status = 'off'; this.buf = []; this.open = null;
    this.tries = 0; this.closed = false;
    this.connect();
  }
  set(status) { if (status !== this.status) { this.status = status; this.onStatus(status); } }
  connect() {
    if (this.closed) return;
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/listen?lang=${this.lang}`);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.t === 'ready') { this.tries = 0; this.set('ready'); }
      if (m.t === 'offline') { this.full = /^daily limit/.test(m.why ?? ''); this.set('offline'); this.giveUp(); }
      if (m.t === 'heard') this.settle(m.id, m);
    };
    ws.onclose = () => {
      this.set('offline'); this.giveUp();
      if (!this.closed) this.again = setTimeout(() => this.connect(), this.full ? 600000 : Math.min(60000, 1000 * 2 ** this.tries++)); // keeps trying, slower each time: every try counts against the day
    };
  }
  /** Starts one spoken turn. Returns a promise of {text, words, waitMs}, or null if it never comes. */
  start(id) {
    if (this.status !== 'ready' || this.ws.readyState !== 1) return Promise.resolve(null);
    this.open = id; this.buf = [];
    this.ws.send(JSON.stringify({ t: 'start', id }));
    return new Promise((resolve) => this.waiting.set(id, resolve));
  }
  audio(frame) {
    if (this.open == null) return;
    this.buf.push(frame);
    if (this.buf.length >= 5) this.flush();
  }
  flush() {
    if (!this.buf.length || this.ws.readyState !== 1) return;
    const pcm = new Int16Array(this.buf.length * 320);
    this.buf.forEach((f, i) => { for (let k = 0; k < 320; k++) pcm[i * 320 + k] = Math.max(-1, Math.min(1, f[k])) * 32767; });
    this.ws.send(pcm.buffer);
    this.buf = [];
  }
  stop() {
    if (this.open == null) return;
    const id = this.open;
    this.flush(); this.open = null;
    if (this.ws.readyState === 1) this.ws.send('{"t":"stop"}');
    setTimeout(() => this.settle(id, null), 15000);
  }
  settle(id, value) { this.waiting.get(id)?.(value); this.waiting.delete(id); }
  giveUp() { for (const id of [...this.waiting.keys()]) this.settle(id, null); this.open = null; }
  close() { this.closed = true; clearTimeout(this.again); this.giveUp(); this.ws.close(); }
}

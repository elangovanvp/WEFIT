// Runs on the audio thread: turns whatever the microphone gives into 20 ms frames at 16 kHz.
class Frames extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / 16000;
    this.out = new Float32Array(320);
    this.n = 0; this.pos = 0; this.sum = 0; this.count = 0;
  }
  process([input]) {
    const x = input[0];
    const len = x ? x.length : 128;
    for (let i = 0; i < len; i++) {
      this.sum += x ? x[i] : 0; this.count++; this.pos++;
      if (this.pos >= this.step) { // averaging the samples in between is a simple low-pass filter
        this.pos -= this.step;
        this.out[this.n++] = this.sum / this.count;
        this.sum = 0; this.count = 0;
        if (this.n === 320) {
          const end = currentTime + (i + 1) / sampleRate;
          this.port.postMessage({ t: (end - 0.02) * 1000, f: this.out }, [this.out.buffer]);
          this.out = new Float32Array(320); this.n = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor('frames', Frames);

import { frequencyToMidi, midiToFrequency } from '../tuner/frequency';
import { downsample } from '../tuner/pcm';
import { detectPitchYin } from '../tuner/yin';
import { OnsetDetector } from '../rhythm/onset';
import type { Target } from './exercise';

// Short Hann-windowed spectral measurements at equal-tempered note frequencies.
// Local maxima are accumulated by pitch class so different voicings can match.
export function analyze(samples: Float32Array, rate: number, a4: number, target: Target) {
  let energy = 0,
    clipped = 0;
  const window = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    energy += samples[i] ** 2;
    if (Math.abs(samples[i]) >= 0.985) clipped++;
    window[i] = samples[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (samples.length - 1)));
  }
  if (!samples.length || energy / samples.length < 0.000015)
    return { correct: null, clarity: null, hint: 'Som baixo. Aproxime o instrumento do microfone.' };
  if (clipped / samples.length > 0.005)
    return { correct: null, clarity: null, hint: 'Som saturado. Afaste o instrumento do microfone.' };
  if (target.midi !== undefined) {
    const pitch = detectPitchYin(samples, { sampleRate: rate });
    if (!pitch) return { correct: null, clarity: null };
    return {
      correct: Math.abs(frequencyToMidi(pitch.frequency, a4) - target.midi) < 0.5,
      clarity: Math.round(100 * pitch.probability),
    };
  }
  const powers: number[] = [];
  for (let midi = 37; midi <= 89; midi++) {
    const coefficient = 2 * Math.cos((2 * Math.PI * midiToFrequency(midi, a4)) / rate);
    let a = 0,
      b = 0;
    for (const sample of window) {
      const value = sample + coefficient * a - b;
      b = a;
      a = value;
    }
    powers.push(Math.max(0, a * a + b * b - coefficient * a * b));
  }
  const chroma = new Array<number>(12).fill(0);
  for (let i = 1; i < powers.length - 1; i++) {
    if (powers[i] > powers[i - 1] && powers[i] >= powers[i + 1])
      chroma[(i + 37) % 12] += Math.sqrt(powers[i]);
  }
  const total = chroma.reduce((a, b) => a + b, 0);
  if (!total || Math.max(...powers) < energy * samples.length * 0.006)
    return { correct: null, clarity: null };
  const inside = target.pitches.reduce((sum, p) => sum + chroma[p], 0);
  const coverage = target.pitches.filter((p) => chroma[p] > total * 0.045).length;
  return { correct: inside / total >= 0.72 && coverage === target.pitches.length, clarity: null };
}

export class AttackListener {
  private detector = new OnsetDetector({ minLevel: 0.0018 });
  private elapsed = 0;
  private attack: number | null = null;
  private buffer: number[] = [];
  private reported = false;
  private quiet = 0;
  private lastLevel = 0;
  private ready = true;
  constructor(
    private onAttack: (at: number, samples: Float32Array, rate: number) => void,
    private onRelease: (end: number) => void,
  ) {}
  push(samples: Float32Array, rate: number) {
    for (let i = 0; i < samples.length; i += 240) {
      const block = samples.subarray(i, i + 240);
      const length = (1000 * block.length) / rate;
      let energy = 0;
      for (const x of block) energy += x * x;
      const level = Math.sqrt(energy / block.length);
      const attacks = this.detector.push(block, rate);
      if (
        level > 0.005 &&
        (this.ready ||
          ((attacks.length > 0 || level > this.lastLevel * 2.8) &&
            this.attack !== null &&
            this.elapsed - this.attack > 140))
      ) {
        this.release(this.elapsed);
        this.attack = this.elapsed;
        this.ready = false;
      }
      this.lastLevel = level;
      if (this.attack !== null) {
        this.quiet = level < 0.003 ? this.quiet + length : 0;
        if (!this.reported) {
          this.buffer.push(...block);
          if (this.buffer.length >= rate * 0.095) {
            // Average neighbouring samples before downsampling for the pitch estimator.
            const stride = Math.max(1, Math.floor(rate / 12000));
            const frame = downsample(Float32Array.from(this.buffer), stride);
            this.onAttack(this.attack, frame, rate / stride);
            this.reported = true;
          }
        }
        if (this.quiet >= 45) this.release(this.elapsed + length - this.quiet);
      }
      this.elapsed += length;
    }
  }
  finish() {
    this.release(this.elapsed);
  }
  private release(at: number) {
    if (this.reported) this.onRelease(at);
    this.buffer = [];
    this.reported = false;
    this.quiet = 0;
    this.attack = null;
    this.ready = true;
  }
}

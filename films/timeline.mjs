// Step 3: trims the spoken lines, evens out their loudness and lays them on one timeline.
// Writes narration.wav (the sound) and timeline.json (when each chapter and each caption starts).
import fs from 'node:fs';
import { readWav, writeWav } from './wav.mjs';

const RATE = 48000;
const FIRST = 0.9; // seconds of silence before the first word of the film
const LEAD = 0.55; // before the first word of the other chapters
const GAP = 0.42; // between two lines
const TAIL = 0.95; // after the last word of a chapter, unless its script says otherwise
const FPS = 30;

/** Cuts the silence around a line, brings it to 48 kHz and gives it the same loudness as the others. */
function prepare({ samples, rate }) {
  let from = 0;
  let to = samples.length - 1;
  while (from < to && Math.abs(samples[from]) < 0.012) from++;
  while (to > from && Math.abs(samples[to]) < 0.012) to--;
  from = Math.max(0, Math.floor(from - rate * 0.03));
  to = Math.min(samples.length, Math.floor(to + rate * 0.09));

  const cut = samples.subarray(from, to);
  const out = new Float32Array(Math.floor((cut.length * RATE) / rate));
  let energy = 0;
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    const position = (i * rate) / RATE;
    const left = Math.floor(position);
    const part = position - left;
    out[i] = (cut[left] ?? 0) * (1 - part) + (cut[left + 1] ?? 0) * part;
    energy += out[i] * out[i];
    peak = Math.max(peak, Math.abs(out[i]));
  }
  const gain = Math.min(0.082 / Math.sqrt(energy / out.length), 0.92 / peak);
  return out.map((value, i) => value * gain * Math.min(1, i / 300, (out.length - 1 - i) / 600));
}

export function timeline(film, chapters) {
  const sounds = [];
  const result = [];
  let time = 0;
  chapters.forEach((chapter, number) => {
    const start = time;
    const lines = [];
    time += number ? LEAD : FIRST;
    chapter.lines.forEach((line, i) => {
      const sound = prepare(readWav(line.file));
      const end = time + sound.length / RATE;
      sounds.push([time, sound]);
      lines.push({ start: +(time - start).toFixed(3), end: +(end - start).toFixed(3), cap: line.cap });
      time = end + (i < chapter.lines.length - 1 ? GAP : 0);
    });
    time += chapter.tail ?? TAIL;
    if (chapter.atLeast) time = Math.max(time, start + chapter.atLeast);
    time = Math.ceil(time * FPS - 1e-6) / FPS;
    result.push({
      id: chapter.id,
      title: chapter.title,
      start: +start.toFixed(4),
      len: +(time - start).toFixed(4),
      lines,
    });
  });

  const track = new Float32Array(Math.ceil(time * RATE));
  for (const [start, sound] of sounds) track.set(sound, Math.round(start * RATE));
  writeWav(`films/${film}/narration.wav`, track, RATE);
  fs.writeFileSync(`films/${film}/timeline.json`, JSON.stringify({ total: time, chapters: result }));
  console.log(`timeline: ${time.toFixed(1)} s, chapters at ${result.map((c) => c.start.toFixed(1)).join(', ')}`);
}

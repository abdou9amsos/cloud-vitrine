// Reads and writes simple WAV files with one channel.
import fs from 'node:fs';

export function readWav(file) {
  const bytes = fs.readFileSync(file);
  let rate = 24000;
  let bits = 16;
  let float = false;
  for (let at = 12; at < bytes.length - 8;) {
    const name = bytes.toString('latin1', at, at + 4);
    const size = bytes.readUInt32LE(at + 4);
    if (name === 'fmt ') {
      float = bytes.readUInt16LE(at + 8) === 3;
      rate = bytes.readUInt32LE(at + 12);
      bits = bytes.readUInt16LE(at + 22);
    }
    if (name === 'data') {
      const data = bytes.subarray(at + 8, at + 8 + size);
      const samples = new Float32Array(data.length / (bits / 8));
      for (let i = 0; i < samples.length; i++) {
        samples[i] = float ? data.readFloatLE(i * 4) : data.readInt16LE(i * 2) / 32768;
      }
      return { samples, rate };
    }
    at += 8 + size + (size & 1);
  }
  throw new Error(`${file} holds no sound`);
}

export function writeWav(file, samples, rate) {
  const bytes = Buffer.alloc(44 + samples.length * 2);
  bytes.write('RIFF', 0);
  bytes.writeUInt32LE(36 + samples.length * 2, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20); // whole numbers
  bytes.writeUInt16LE(1, 22); // one channel
  bytes.writeUInt32LE(rate, 24);
  bytes.writeUInt32LE(rate * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((value, i) => bytes.writeInt16LE(Math.round(Math.max(-1, Math.min(1, value)) * 32767), 44 + i * 2));
  fs.writeFileSync(file, bytes);
}

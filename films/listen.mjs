// Step 2: a second model (Whisper) writes down what it hears, to catch words that the voice says badly.
// Read the lines it prints and listen to them: a difference is often only spelling.
import { env, pipeline } from '@huggingface/transformers';
import { readWav } from './wav.mjs';

const plain = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function resample({ samples, rate }, to) {
  const out = new Float32Array(Math.floor((samples.length * to) / rate));
  for (let i = 0; i < out.length; i++) {
    const position = (i * rate) / to;
    const left = Math.floor(position);
    const part = position - left;
    out[i] = samples[left] * (1 - part) + (samples[left + 1] ?? 0) * part;
  }
  return out;
}

export async function listen(lines) {
  if (process.env.WHISPER) env.cacheDir = process.env.WHISPER;
  const hear = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-base.en', {
    dtype: { encoder_model: 'fp32', decoder_model_merged: 'q8' },
    device: 'cpu',
  });
  let different = 0;
  for (const { file, say } of lines) {
    const { text } = await hear(resample(readWav(file), 16000));
    if (plain(text) === plain(say)) continue;
    different++;
    console.log(`  said:  ${say}\n  heard: ${text.trim()}`);
  }
  console.log(`listen: ${lines.length - different} of ${lines.length} lines heard word for word`);
}

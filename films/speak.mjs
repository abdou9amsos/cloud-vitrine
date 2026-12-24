// Step 1: reads every line of the script aloud with Kokoro, a small open text-to-speech model.
// A line is skipped when its text has not changed since the last run.
import fs from 'node:fs';
import { AutoTokenizer, StyleTextToSpeech2Model, env } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';

export async function speak(film, lines) {
  fs.mkdirSync(`films/${film}/wav`, { recursive: true });
  const changed = lines.filter(({ file, say }) => {
    const text = `${file}.txt`;
    return !fs.existsSync(file) || !fs.existsSync(text) || fs.readFileSync(text, 'utf8') !== say;
  });
  console.log(`speak: ${changed.length} of ${lines.length} lines to read`);
  if (!changed.length) return;

  // MODELS can name a folder that already holds the model, to work without a connection
  if (process.env.MODELS) {
    env.allowRemoteModels = false;
    env.localModelPath = process.env.MODELS;
  }
  const model = await StyleTextToSpeech2Model.from_pretrained(MODEL, { dtype: 'fp32', device: 'cpu' });
  const voice = new KokoroTTS(model, await AutoTokenizer.from_pretrained(MODEL));
  for (const { file, say } of changed) {
    const audio = await voice.generate(say, { voice: 'af_heart', speed: 1 });
    await audio.save(file);
    fs.writeFileSync(`${file}.txt`, say);
    console.log(`  ${(audio.audio.length / audio.sampling_rate).toFixed(1)} s  ${say}`);
  }
}

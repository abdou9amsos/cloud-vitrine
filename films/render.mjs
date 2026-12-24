// Step 4: draws the film in several pages at once, then joins picture and sound into one MP4 file.
import fs from 'node:fs';
import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { launch, serve } from '../tools/browser.mjs';

const FPS = 30;
const BITRATE = 1_100_000;
const PAGES = 4;

const bytes = (text) => new Uint8Array(Buffer.from(text, 'base64'));

export async function render(film, { poster }) {
  const { total } = JSON.parse(fs.readFileSync(`films/${film}/timeline.json`));
  const frames = Math.round(total * FPS);
  const started = Date.now();
  const server = await serve('films');
  const browser = await launch();
  try {
    const open = async () => {
      const page = await browser.newPage();
      page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
      await page.goto(`${server.url}film.html`);
      if ((await page.evaluate((film) => boot(film), film)) < 3) throw new Error('the fonts did not load');
      return page;
    };
    const pictures = Array.from({ length: PAGES }, async (_, i) => {
      const page = await open();
      const from = Math.round((frames * i) / PAGES);
      const to = Math.round((frames * (i + 1)) / PAGES);
      return page.evaluate((...args) => encodeFrames(...args), from, to, FPS, BITRATE);
    });
    const other = await open();
    const sound = await other.evaluate((film) => encodeSound(film), film);
    const image = await other.evaluate((time) => still(time), poster);
    const parts = await Promise.all(pictures);
    if (new Set(parts.map((part) => part.description)).size !== 1) throw new Error('the parts use different settings');

    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
      video: { codec: 'avc', width: 1920, height: 1080, frameRate: FPS },
      audio: { codec: 'aac', numberOfChannels: 1, sampleRate: 48000 },
    });
    let setup = {
      decoderConfig: {
        codec: 'avc1.640028',
        codedWidth: 1920,
        codedHeight: 1080,
        description: bytes(parts[0].description),
        colorSpace: { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false },
      },
    };
    for (const chunk of parts.flatMap((part) => part.chunks)) {
      muxer.addVideoChunkRaw(bytes(chunk.data), chunk.key ? 'key' : 'delta', chunk.time, chunk.length, setup);
      setup = undefined;
    }
    setup = {
      decoderConfig: {
        codec: 'mp4a.40.2',
        numberOfChannels: 1,
        sampleRate: 48000,
        description: bytes(sound.description),
      },
    };
    for (const chunk of sound.chunks) {
      muxer.addAudioChunkRaw(bytes(chunk.data), chunk.key ? 'key' : 'delta', chunk.time, chunk.length, setup);
      setup = undefined;
    }
    muxer.finalize();
    fs.writeFileSync(`site/${film}/film.mp4`, Buffer.from(target.buffer));
    fs.writeFileSync(`site/${film}/poster.jpg`, Buffer.from(image, 'base64'));
    const drawn = parts.reduce((sum, part) => sum + part.chunks.length, 0);
    const size = (target.buffer.byteLength / 2 ** 20).toFixed(1);
    console.log(`render: ${drawn} of ${frames} frames, ${size} MB, ${Math.round((Date.now() - started) / 1000)} s`);
  } finally {
    await browser.close();
    server.close();
  }
}

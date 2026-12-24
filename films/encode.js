// Runs inside the browser. Draws the frames of a film with its film.js and encodes them, then encodes the sound.
/* global g:writable, TL:writable, frame, caption:writable */
const screen2d = document.getElementById('screen');
const FONTS = [
  '700 40px "Red Hat Display"',
  '800 40px "Red Hat Display"',
  '500 40px "Red Hat Text"',
  '600 40px "Red Hat Text"',
  '700 40px "Red Hat Text"',
  '500 40px "Red Hat Mono"',
  '700 40px "Red Hat Mono"',
];

/** Loads the drawings, the timeline and the fonts of one film. Returns how many fonts arrived. */
async function boot(film) {
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${film}/film.js`;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`cannot load ${script.src}`));
    document.head.append(script);
  });
  g = screen2d.getContext('2d', { alpha: false });
  TL = await (await fetch(`${film}/timeline.json`)).json();
  await Promise.all(FONTS.map((font) => document.fonts.load(font)));
  return [...document.fonts].filter((font) => font.status === 'loaded').length;
}

function base64(bytes) {
  let text = '';
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  return btoa(text);
}

/** Collects what an encoder produces: the chunks, and the codec description that the MP4 file needs. */
function collector() {
  const result = { chunks: [], description: null };
  const output = (chunk, info) => {
    const bytes = new Uint8Array(chunk.byteLength);
    chunk.copyTo(bytes);
    result.chunks.push({
      key: chunk.type === 'key',
      time: chunk.timestamp,
      length: chunk.duration,
      data: base64(bytes),
    });
    const description = info?.decoderConfig?.description;
    if (description && !result.description)
      result.description = base64(new Uint8Array(description.buffer ?? description));
  };
  return { result, output };
}

/** Draws and encodes the frames from one number up to another. */
async function encodeFrames(from, to, fps, bitrate) {
  const { result, output } = collector();
  let failed = null;
  const encoder = new VideoEncoder({ output, error: (e) => (failed = e) });
  encoder.configure({
    codec: 'avc1.640028',
    width: 1920,
    height: 1080,
    bitrate,
    framerate: fps,
    bitrateMode: 'variable',
    latencyMode: 'quality',
    hardwareAcceleration: 'prefer-software',
    avc: { format: 'avc' },
  });
  for (let i = from; i < to; i++) {
    if (failed) throw failed;
    frame(i / fps);
    const picture = new VideoFrame(screen2d, {
      timestamp: Math.round((i * 1e6) / fps),
      duration: Math.round(1e6 / fps),
    });
    encoder.encode(picture, { keyFrame: (i - from) % (fps * 4) === 0 });
    picture.close();
    while (encoder.encodeQueueSize > 4) {
      await new Promise((resolve) => {
        const channel = new MessageChannel();
        channel.port1.onmessage = resolve;
        channel.port2.postMessage(0);
      });
    }
  }
  await encoder.flush();
  encoder.close();
  return result;
}

async function encodeSound(film) {
  const wav = await (await fetch(`${film}/narration.wav`)).arrayBuffer();
  const samples = Float32Array.from(new Int16Array(wav, 44), (value) => value / 32768);
  const { result, output } = collector();
  const encoder = new AudioEncoder({ output, error: (e) => console.error(e) });
  encoder.configure({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 1, bitrate: 96000 });
  for (let start = 0; start < samples.length; start += 4800) {
    const data = samples.subarray(start, Math.min(start + 4800, samples.length));
    const timestamp = Math.round((start * 1e6) / 48000);
    encoder.encode(
      new AudioData({
        format: 'f32',
        sampleRate: 48000,
        numberOfFrames: data.length,
        numberOfChannels: 1,
        timestamp,
        data,
      }),
    );
  }
  await encoder.flush();
  return result;
}

/** One frame without its caption, as the picture that waits on the page before the film starts. */
function still(time) {
  const draw = caption;
  caption = () => {};
  frame(time);
  caption = draw;
  const small = document.createElement('canvas');
  small.width = 1280;
  small.height = 720;
  small.getContext('2d').drawImage(screen2d, 0, 0, 1280, 720);
  return small.toDataURL('image/jpeg', 0.86).split(',')[1];
}

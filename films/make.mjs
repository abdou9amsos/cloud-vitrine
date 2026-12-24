// Makes one film from its script: npm run film ec2
// To run some of the steps only: npm run film ec2 timeline render
import { listen } from './listen.mjs';
import { render } from './render.mjs';
import { speak } from './speak.mjs';
import { timeline } from './timeline.mjs';

const [film, ...only] = process.argv.slice(2);
if (!['ec2', 'vpc'].includes(film)) throw new Error('Say which film to make: ec2 or vpc');

const { chapters: script, poster } = await import(`./${film}/script.mjs`);
// a line is either a text, or what the voice reads (say) next to what the caption shows (cap)
const chapters = script.map((chapter) => ({
  ...chapter,
  lines: chapter.lines.map((line, i) => {
    const { say, cap } = typeof line === 'string' ? { say: line, cap: line } : line;
    return { say, cap, file: `films/${film}/wav/${chapter.id}_${i}.wav` };
  }),
}));
const lines = chapters.flatMap((chapter) => chapter.lines);

const steps = {
  speak: () => speak(film, lines),
  listen: () => listen(lines),
  timeline: () => timeline(film, chapters),
  render: () => render(film, { poster }),
};
for (const [name, run] of Object.entries(steps)) if (!only.length || only.includes(name)) await run();

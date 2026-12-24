// Runs the tests, four browsers at a time: npm test, or only some of them: npm test vpc quiz
import { spawn } from 'node:child_process';

const jobs = [
  'home 1240 light',
  'home 390 dark',
  ...[
    'film',
    'asg',
    'quiz',
    'hero1',
    'hero2',
    'hero3',
    'ami',
    'scaling',
    'instance',
    'types',
    'pricing',
    'details',
    'still',
    'theme',
    'contrast',
    'scroll',
    'norange',
  ].map((g) => 'ec2 ' + g),
  ...[
    'film 390 dark',
    'asg 390 dark',
    'quiz 390',
    'hero1 390 dark',
    'types 390',
    'details 390',
    'contrast 390 dark',
  ].map((g) => 'ec2 ' + g),
  ...[
    'film',
    'hero',
    'cut',
    'routes',
    'security',
    'secshots',
    'logs',
    'peer',
    'mesh',
    'endp',
    'hybrid',
    'client',
    'clues',
    'details',
    'quiz',
    ...(process.env.SHOTS ? ['heroshots'] : []), // pictures only
    'still',
    'theme',
    'contrast',
    'keys',
    'scroll',
    'norange',
  ].map((g) => 'vpc ' + g),
  ...[
    'film 390 dark',
    'hero 390 dark',
    'security 390',
    'logs 390',
    'quiz 390',
    'clues 390 dark',
    'details 390',
    'client 390',
    'contrast 390 dark',
  ].map((g) => 'vpc ' + g),
  ...['ec2', 'vpc'].flatMap((l) =>
    [
      'light 360 390 480 600',
      'dark 640 641 720 820',
      'light 899 900 980 1000',
      'dark 1024 1100 1160 1240',
      'light 1366 1536 1920',
    ].map((w) => `layout ${l} ${w}`),
  ),
  'canvas 360 390',
  'canvas 640 820',
  'canvas 1000 1240',
  'canvas 1536 1920',
].filter((job) => process.argv.slice(2).every((word) => job.split(' ').includes(word)));

const total = jobs.length,
  started = Date.now(),
  failed = [];
const worker = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const [file, ...args] = job.split(' ');
    const code = await new Promise((resolve) => {
      let output = '';
      const child = spawn(process.execPath, [`tests/${file}.mjs`, ...args]);
      for (const stream of [child.stdout, child.stderr]) stream.on('data', (data) => (output += data));
      child.on('close', (code) => {
        console.log(output.trim());
        resolve(code);
      });
    });
    if (code) failed.push(job);
  }
};
await Promise.all(Array.from({ length: +(process.env.BROWSERS ?? 4) }, worker));
const seconds = Math.round((Date.now() - started) / 1000);
console.log(
  failed.length
    ? `\n${failed.length} of ${total} tests failed in ${seconds} s:\n  ${failed.join('\n  ')}`
    : `\nAll ${total} tests passed in ${seconds} s`,
);
process.exitCode = failed.length ? 1 : 0;

// A small web server and a browser without a window, shared by the film scripts and the tests.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.wav': 'audio/wav',
};

/** Serves a folder the way a static host does: folders open their index.html, and films can be read in parts. */
export function serve(folder, { port = 0, ranges = true } = {}) {
  const root = path.resolve(folder);
  const server = http.createServer((request, response) => {
    const address = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let file = path.join(root, address);
    if (!file.startsWith(root) || !fs.existsSync(file)) return response.writeHead(404).end();
    if (fs.statSync(file).isDirectory()) {
      if (!address.endsWith('/')) return response.writeHead(308, { location: address + '/' }).end();
      file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) return response.writeHead(404).end();
    }
    const size = fs.statSync(file).size;
    const headers = { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' };
    const part = ranges && /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? '');
    if (ranges) headers['accept-ranges'] = 'bytes';
    if (part) {
      const start = +part[1];
      const end = part[2] ? +part[2] : size - 1;
      response.writeHead(206, {
        ...headers,
        'content-range': `bytes ${start}-${end}/${size}`,
        'content-length': end - start + 1,
      });
      fs.createReadStream(file, { start, end }).pipe(response);
    } else {
      response.writeHead(200, { ...headers, 'content-length': size });
      fs.createReadStream(file).pipe(response);
    }
  });
  return new Promise((resolve) =>
    server.listen(port, '127.0.0.1', () =>
      resolve({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() }),
    ),
  );
}

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

/** Starts Chrome or Edge without a window. Set BROWSER to the path of another one. */
export function launch() {
  const executablePath = process.env.BROWSER ?? BROWSERS.find((file) => fs.existsSync(file));
  if (!executablePath) throw new Error('No Chrome or Edge found. Set BROWSER to the path of one.');
  return puppeteer.launch({
    executablePath,
    headless: true,
    protocolTimeout: 600_000,
    args: [
      '--no-first-run',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
}

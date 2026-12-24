// Opens the website on this computer: npm start
import { serve } from './browser.mjs';

const { url } = await serve('site', { port: 8080 });
console.log(`Cloud Vitrine is running at ${url}`);

import { readFileSync } from 'node:fs';

const HOST = 'clicky.importdhruv.in';
const KEY = '26c5e62e96a5691b02e61643a93b3205';
const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

if (urlList.length === 0) {
  throw new Error('No URLs found in public/sitemap.xml');
}

const payload = {
  host: HOST,
  key: KEY,
  keyLocation: `https://${HOST}/${KEY}.txt`,
  urlList,
};

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

console.log(`IndexNow submitted ${urlList.length} URLs: HTTP ${res.status}`);
const text = await res.text();
if (text) console.log(text);

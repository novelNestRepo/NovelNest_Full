/**
 * Collects the stories for the atlas game: npx tsx scripts/build-atlas.ts [cache folder]
 * They are shipped as files because Wikipedia limits how often one address may ask.
 * Articles are kept in the cache folder, so a stopped run carries on where it left off.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import lands from '../src/data/lands.json';
import { toStory } from './atlas-story';

const cache = process.argv[2] ?? join(__dirname, '../.next/cache/atlas');
const target = join(__dirname, '../public/atlas/stories');
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function article(title: string): Promise<string> {
  const file = join(cache, `${encodeURIComponent(title)}.html`);
  if (existsSync(file)) return readFileSync(file, 'utf8');
  const query = new URLSearchParams({ action: 'parse', page: title, prop: 'text', redirects: '1', format: 'json', formatversion: '2', maxlag: '5' });
  for (let attempt = 1; attempt <= 8; attempt++) {
    const res = await fetch(`https://en.wikipedia.org/w/api.php?${query}`, { headers: { 'User-Agent': 'history-atlas/1.0' } }).catch(() => null);
    const html = res?.ok ? (await res.json()).parse?.text : null;
    if (html) {
      writeFileSync(file, html);
      await pause(900);
      return html;
    }
    const wait = Number(res?.headers.get('retry-after')) || attempt * 10;
    console.log(`${title}: ${res?.status ?? 'no answer'}, waiting ${wait}s`);
    await pause(wait * 1000);
  }
  throw new Error(`Could not fetch ${title}`);
}

(async () => {
  mkdirSync(cache, { recursive: true });
  mkdirSync(target, { recursive: true });
  for (const { article: title, file } of Object.values(lands)) {
    const story = toStory(await article(title), title);
    if (!story.chapters.length) console.log(`NO STORY: ${title}`);
    writeFileSync(join(target, `${file}.json`), JSON.stringify(story));
  }
  console.log(`Done: ${Object.keys(lands).length} lands`);
})();

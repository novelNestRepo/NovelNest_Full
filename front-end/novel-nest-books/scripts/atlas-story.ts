import * as cheerio from 'cheerio';
import type { LandStory, StoryChapter } from '../src/lib/types/atlas';

const WIKI = 'https://en.wikipedia.org';
const MOST_CHAPTERS = 9;
const NOT_STORY =
  /^(contents|see also|references?|notes?|citations?|sources?|bibliography|further reading|external links|footnotes|gallery|historiography|works cited|primary sources|explanatory notes|literature|general|maps?|timeline|list of|genetic|etymology|names?$|toponymy|terminology|overview$|social conditions|society|culture|econom|demograph|geograph|religion$|language|women|role of|recent archaeolog|names? of|history of the media)/i;
const DATE =
  /\b(?:(?:c\.|circa|around|about)\s?)?(?:\d+(?:\.\d+)?\smillion\syears\sago|\d{1,3}(?:,\d{3})+\s(?:years ago|BCE?|BP)|\d{1,4}\s(?:BCE?|AD|CE)\b|(?:AD\s)?\d{1,2}(?:st|nd|rd|th)[\s-](?:century|millennium)(?:\s(?:BCE?|AD|CE))?|(?:1\d|20)\d{2}s?\b)/i;

const tidy = (text: string) =>
  text
    .replace(/\[[^\]]{1,24}\]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:)])/g, '$1')
    .replace(/\(\s*[;,]?\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

/** The opening sentences, without cutting one in half or stopping at "St." or "c.". */
export function opening(text: string, limit = 460): string {
  const sentences = text.split(/(?<=[a-z0-9)”"'][.!?]["”]?)(?<!\b(?:c|ca|St|Dr|Mr|Mrs|vs|No|Gen|Col|Lt|Sr|Jr|approx|lit|fl|r|b|d)\.)\s+(?=[A-Z“"À-Þ])/);
  let kept = '';
  for (const sentence of sentences) {
    if (kept && kept.length + sentence.length > limit) break;
    kept += (kept ? ' ' : '') + sentence;
  }
  // Text that introduces a list we don't show
  if (kept.endsWith(':')) kept = kept.replace(/(?<=[.!?])\s[^.!?]*:$/, '').replace(/:$/, '.');
  if (kept.length <= limit * 1.7) return /[\p{L}\d)]$/u.test(kept) ? `${kept}.` : kept;
  return `${kept.slice(0, limit).replace(/[\s,;:]+\S*$/, '')}…`;
}

const RANGE = /\b(c\.\s?)?(\d[\d,]*)\s?(BCE?|AD|CE)?\s?[–-]\s?(?:c\.\s?)?(?:\d[\d,]*\s?(BCE?|AD|CE)?|present)(?![\d-]|\s?(?:%|km|m\b|years|people|million))/;
const DEEP_PAST = /prehist|pre-hist|ancient|antiquity|paleo|palaeo|neolith|stone age|bronze age|iron age|first (?:people|inhabit|settle)|early (?:history|inhabit|human|settle)|indigenous|pre-?colum|pre-?colon/i;

/** When a chapter begins: "3150–332 BC" starts in 3150 BC. */
export function whenOf(title: string, text: string): string | null {
  for (const source of [title, text]) {
    const range = source.match(RANGE);
    const date = [...source.matchAll(new RegExp(DATE, 'gi'))].find(([found]) => {
      // "Dug up in 1992" is not when prehistory happened
      const year = /^(1[6-9]|20)\d\ds?$/.test(found) ? parseInt(found) : 0;
      return !(year && DEEP_PAST.test(title));
    });
    if (range && (range[3] || range[4] || (source === title ? /^\d{3,4}$/ : /^\d{4}$/).test(range[2])) && (!date || range.index! <= date.index!)) {
      const era = range[3] ?? range[4];
      const modern = !era && DEEP_PAST.test(title) && Number(range[2]) >= 1600;
      if (!modern) return `${range[1] ? 'c. ' : ''}${range[2]}${era ? ` ${era}` : ''}`;
    }
    if (date) return /pre-?$/i.test(source.slice(0, date.index)) ? `Before ${date[0]}` : date[0];
  }
  return null;
}

/** Turns a Wikipedia article into short chapters, oldest first as the article tells them. */
export function toStory(html: string, article: string): LandStory {
  const $ = cheerio.load(html);
  $('style, script, sup, table, .hatnote, .mw-editsection, .navbox, .metadata, .noprint, .toc, #toc, .mw-empty-elt, .mw-kartographer-container, .geo-inline-hidden, .geo-nondefault, .rt-commentedText .IPA').remove();

  type Draft = { title: string; level: number; paragraphs: string[]; image: StoryChapter['image'] };
  const drafts: Draft[] = [];
  let draft: Draft = { title: '', level: 1, paragraphs: [], image: null };
  $('h2, h3, p, figure').each((_, el) => {
    const node = $(el);
    if (el.tagName === 'h2' || el.tagName === 'h3') {
      drafts.push(draft);
      draft = { title: tidy(node.text()), level: Number(el.tagName[1]), paragraphs: [], image: null };
    } else if (el.tagName === 'p') {
      const text = tidy(node.text());
      if (text.length > 80 && !node.closest('figure, blockquote, li').length) draft.paragraphs.push(text);
    } else if (!draft.image) {
      const img = node.find('img').first();
      const src = (img.attr('srcset')?.match(/(\S+)\s2x/)?.[1] ?? img.attr('src') ?? '').replace(/^\/\//, 'https://').replace(/\?.*$/, '');
      const file = node.find('a[href^="/wiki/File:"]').attr('href');
      const width = Number(img.attr('width'));
      // Only Commons pictures: those are free to show elsewhere.
      if (file && width >= 120 && /^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//.test(src) && !/\.(ogg|webm|ogv)/i.test(file)) {
        draft.image = { src, caption: tidy(node.find('figcaption').text()).slice(0, 180), page: WIKI + file };
      }
    }
  });
  drafts.push(draft);

  // An article about the land itself keeps its past in one "History" section.
  let sections = drafts.slice(1);
  let heading = 2;
  if (!/^History of|conflict$/.test(article)) {
    const from = sections.findIndex((s) => s.level === 2 && /history/i.test(s.title));
    if (from >= 0) {
      const length = sections.slice(from + 1).findIndex((s) => s.level === 2);
      sections = sections.slice(from, length < 0 ? undefined : from + 1 + length);
      heading = 3;
    } else {
      sections = [];
    }
  }

  // Each main heading takes in what its smaller headings say.
  let chapters: Draft[] = [];
  let skipping = false;
  for (const section of sections) {
    if (section.level <= heading) {
      skipping = NOT_STORY.test(section.title);
      if (!skipping) chapters.push({ ...section, paragraphs: [...section.paragraphs] });
    } else if (!skipping && chapters.length) {
      const parent = chapters[chapters.length - 1];
      parent.paragraphs.push(...section.paragraphs);
      parent.image ??= section.image;
    }
  }
  chapters = chapters.filter((c) => c.paragraphs.length);

  // Little structure to go on: tell it paragraph by paragraph.
  if (chapters.length < 3) {
    const all = chapters.length ? chapters : [{ ...drafts[0], title: '' }];
    chapters = all.flatMap((c) =>
      c.paragraphs.map((text, i) => ({ title: i ? '' : c.title, level: 2, paragraphs: [text], image: i ? null : c.image }))
    );
  }
  if (chapters.length > MOST_CHAPTERS) {
    const step = (chapters.length - 1) / (MOST_CHAPTERS - 1);
    chapters = Array.from({ length: MOST_CHAPTERS }, (_, i) => chapters[Math.round(i * step)]);
  }

  return {
    chapters: chapters.map(({ title, paragraphs, image }) => {
      const text = opening(paragraphs[0]);
      const when = whenOf(title, text);
      return { title: /^history$/i.test(title) ? 'Beginnings' : title, when, text, image };
    }),
    source: `${WIKI}/wiki/${encodeURIComponent(article.replace(/ /g, '_'))}`,
  };
}

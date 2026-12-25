import * as cheerio from 'cheerio';
import type { books } from '@/db/schema';

type DbBook = typeof books.$inferSelect;

export interface Chapter {
  title: string;
  html: string;
  /** First page of the chapter, counted across the whole book from 1. */
  start: number;
  pages: number;
}

export type Access =
  | { kind: 'text'; id: string }
  | { kind: 'scan'; embed: string }
  | { kind: 'borrow' | 'catalogue' | 'none'; url: string | null };

const CHARS_PER_PAGE = 1800;
const LONGEST_CHAPTER = 60_000;
const SHORTEST_CHAPTER = 500;

const getJson = async (url: string) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(12_000), next: { revalidate: 86_400 } });
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return res.json();
};

const scan = (id: string): Access => ({ kind: 'scan', embed: `https://archive.org/embed/${id}` });

/** How this book can be read. Only known addresses are ever fetched. */
export async function getAccess(book: DbBook): Promise<Access> {
  const url = book.pdfUrl;
  if (!url) return { kind: 'none', url: null };

  const gutenberg = url.match(/^https?:\/\/(?:www\.)?gutenberg\.org\/ebooks\/(\d+)/);
  if (gutenberg) return { kind: 'text', id: gutenberg[1] };

  const archive = url.match(/^https?:\/\/archive\.org\/details\/([\w.-]+)/);
  if (archive) {
    const item = await getJson(`https://archive.org/metadata/${archive[1]}`);
    if (item.metadata?.['access-restricted-item']) return { kind: 'borrow', url };
    const readable = item.files?.some((f: { name: string }) => /\.(pdf|epub|djvu)$|_(jp2|tif)\.(zip|tar)$/i.test(f.name));
    return readable ? scan(archive[1]) : { kind: 'none', url };
  }

  const work = url.match(/^https?:\/\/openlibrary\.org(\/works\/\w+)/);
  if (work) {
    const found = await getJson(`https://openlibrary.org/search.json?q=key:${work[1]}&fields=ebook_access,ia`);
    const { ebook_access, ia } = found.docs?.[0] ?? {};
    if (ebook_access === 'public' && /^[\w.-]+$/.test(ia?.[0] ?? '')) return scan(ia[0]);
    return { kind: ebook_access === 'borrowable' ? 'borrow' : 'none', url };
  }

  return { kind: 'catalogue', url };
}

const KEEP = new Set(
  'p br hr h1 h2 h3 h4 h5 h6 blockquote ul ol li dl dt dd em i strong b small sup sub u s cite q pre code table caption thead tbody tfoot tr th td div span figure figcaption img abbr'.split(' ')
);
const DROP = 'script, style, link, meta, title, iframe, object, embed, form, input, button, select, textarea, svg, math, audio, video, template, noscript, #pg-header, #pg-footer';

/** Turns a Project Gutenberg page into plain, safe chapters. */
export function toChapters(source: string, baseUrl: string): Chapter[] {
  const $ = cheerio.load(source);
  $(DROP).remove();
  $('body').find('*').contents().filter((_, node) => node.type === 'comment').remove();

  const spaced = $('p[style*="margin-top: 3em"], p[style*="margin-top: 4em"]').toArray();
  $('body *').each((_, el) => {
    if (el.type !== 'tag') return;
    const tag = el.tagName.toLowerCase();
    if (!KEEP.has(tag)) {
      $(el).replaceWith($(el).contents());
      return;
    }
    const { src, alt, class: names = '', colspan, rowspan, dir } = el.attribs;
    el.attribs = {};
    if (dir === 'rtl' || dir === 'ltr') el.attribs.dir = dir;
    if (/^\d+$/.test(colspan ?? '')) el.attribs.colspan = colspan;
    if (/^\d+$/.test(rowspan ?? '')) el.attribs.rowspan = rowspan;
    if (/poem|poetry|verse|stanza|linegroup/i.test(names)) el.attribs.class = 'verse';
    if (/pagenum|page-num|pageno/i.test(names)) return void $(el).remove();
    if (tag === 'img') {
      const image = URL.canParse(src ?? '', baseUrl) ? new URL(src, baseUrl) : null;
      if (image?.protocol !== 'https:' || image.hostname !== 'www.gutenberg.org') return void $(el).remove();
      el.attribs.src = image.href;
      el.attribs.alt = alt ?? '';
      el.attribs.loading = 'lazy';
      if (/drop-?cap/i.test(names)) el.attribs.class = 'dropcap';
    }
  });

  // Some plain files have no headings at all, only short lines set far below the last paragraph.
  if (!$('h1, h2, h3, h4').length) {
    spaced.forEach((el) => {
      const text = $(el).text().trim();
      if (text && text.length < 80) el.tagName = 'h2';
    });
  }

  // Open up wrappers until every chapter heading sits at the top level.
  const flatten = (nodes: cheerio.Cheerio<any>): any[] =>
    nodes.toArray().flatMap((node: any) =>
      node.type === 'tag' && ['div', 'span', 'blockquote'].includes(node.tagName) && $(node).find('h1, h2, h3, h4').length
        ? flatten($(node).contents())
        : [node]
    );
  const blocks = flatten($('body').contents());
  const count = (tag: string) => blocks.filter((b) => b.tagName === tag).length;
  const breaks = ['h1', 'h2'];
  if (count('h2') < 2) breaks.push('h3');
  if (count('h2') < 2 && count('h3') < 2 && count('h4') > 2) breaks.push('h4', 'h5');

  // A line break or a numbered span inside a heading still separates words.
  const headingText = (block: any) =>
    cheerio.load($.html(block).replace(/<br\s*\/?>|<\/(span|div|p|small)>/g, '$& ')).text().replace(/\s+/g, ' ').trim();

  const parts: { title: string; html: string; size: number }[] = [];
  let part = { title: '', html: '', size: 0 };
  let afterHeading = false;
  const close = (title: string) => {
    if (part.html) parts.push(part);
    part = { title, html: '', size: 0 };
  };
  for (const block of blocks) {
    const text = $(block).text().replace(/\s+/g, ' ').trim();
    const heading = block.type === 'tag' && breaks.includes(block.tagName) ? headingText(block) : '';
    if (heading && part.size >= SHORTEST_CHAPTER) close(heading);
    else if (heading) part.title = afterHeading && !/^chapter\b|\bkapitel$/i.test(heading) ? `${part.title.replace(/\.$/, '')}: ${heading}` : heading;
    else if (part.size > LONGEST_CHAPTER) close(`${part.title.replace(/ \(continued\)$/, '')} (continued)`);
    part.html += $.html(block);
    part.size += text.length;
    if (text) afterHeading = !!heading;
  }
  if (part.size < SHORTEST_CHAPTER && parts.length) parts[parts.length - 1].html += part.html;
  else close('');

  let start = 1;
  return parts.map(({ title, html, size }, i) => {
    const pages = Math.max(1, Math.ceil(size / CHARS_PER_PAGE));
    const chapter = { title: title.slice(0, 120) || (i ? `Part ${i + 1}` : 'Opening pages'), html, start, pages };
    start += pages;
    return chapter;
  });
}

const recent = new Map<string, Promise<Chapter[]>>();

/** Chapters of a Gutenberg book, with the last few kept in memory while a reader turns pages. */
export function getChapters(id: string): Promise<Chapter[]> {
  const known = recent.get(id);
  if (known) return known;
  const loading = (async () => {
    const open = () =>
      fetch(`https://www.gutenberg.org/ebooks/${id}.html.images`, { signal: AbortSignal.timeout(18_000), cache: 'no-store' });
    const res = await open().catch(open); // A dropped connection usually works the second time
    if (!res.ok) throw new Error(`Gutenberg answered ${res.status}`);
    const chapters = toChapters(await res.text(), res.url);
    if (!chapters.length) throw new Error(`No text found in Gutenberg ${id}`);
    return chapters;
  })();
  recent.set(id, loading);
  loading.catch(() => recent.delete(id));
  if (recent.size > 6) recent.delete(recent.keys().next().value!);
  return loading;
}

import german from "@/data/german.json";

export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  description?: string | null;
  coverImage?: string | null;
  source?: string | null;
  language?: string | null;
  pdfUrl?: string | null;
}

/** Books from these sources open inside NovelNest. A few Archive.org ones turn out to be borrow-only. */
export const opensHere = (book: LibraryBook) =>
  book.source === "Project Gutenberg" || book.source === "Archive.org";

const LANGUAGES: Record<string, string> = {
  en: "English", eng: "English", english: "English",
  ar: "Arabic", ara: "Arabic", arabic: "Arabic",
  fr: "French", fre: "French", fra: "French", french: "French",
  de: "German", ger: "German", deu: "German", german: "German",
  es: "Spanish", spa: "Spanish", spanish: "Spanish",
};

/** The catalogue mixes codes and names, so "ara", "ar" and "Arabic" all mean Arabic. */
export const languageOf = (book: LibraryBook) => LANGUAGES[book.language?.trim().toLowerCase() ?? ""] ?? "Other";

const CODES: Record<string, string> = { English: "en", Arabic: "ar", French: "fr", German: "de", Spanish: "es" };

/** The code browsers use to hyphenate, translate and read text aloud. */
export const languageCode = (book: LibraryBook): string | undefined => CODES[languageOf(book)];

const GRADED = new Map(german.map((book, order) => [`https://www.gutenberg.org/ebooks/${book.gutenberg}`, { ...book, order }]));

/** Our own estimate of how hard a book is for someone learning its language. */
export const gradeOf = (book: LibraryBook) => GRADED.get(book.pdfUrl ?? "");

/** Graded books first, easiest at the top. */
export const byLevel = (a: LibraryBook, b: LibraryBook) => (gradeOf(a)?.order ?? 999) - (gradeOf(b)?.order ?? 999);

const plain = (text = "") => text.toLowerCase().replace(/\s+/g, " ").trim();

/** Some books were imported more than once. */
export function withoutRepeats<T extends LibraryBook>(books: T[]): T[] {
  const seen = new Set<string>();
  return books.filter((book) => {
    const key = `${plain(book.title)}|${plain(book.author)}`;
    return !seen.has(key) && seen.add(key);
  });
}

/** Five books a reader can open right away, a different set each day. */
export function picksForToday<T extends LibraryBook>(books: T[], count = 5): T[] {
  const ready = withoutRepeats(books).filter((book) => book.source === "Project Gutenberg" && book.coverImage && !gradeOf(book));
  if (ready.length <= count) return ready;
  const day = Math.floor(Date.now() / 86_400_000);
  const step = Math.floor(ready.length / count);
  return Array.from({ length: count }, (_, i) => ready[(day * 7 + i * step) % ready.length]);
}

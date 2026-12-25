/** How a book can be opened: our own reader, Archive.org's page viewer, or only on another site. */
export type Access =
  | { kind: "text" }
  | { kind: "scan"; embed: string }
  | { kind: "borrow" | "catalogue" | "none"; url: string | null };

export interface ChapterPage {
  html: string;
  chapters: { title: string; start: number; pages: number }[];
  source: string;
}

export interface MarkedPage {
  bookId: string;
  title: string;
  author: string;
  coverImage: string | null;
  page: number;
  markedAt: string;
}

export interface ShelfBook {
  bookId: string;
  title: string;
  author: string;
  coverImage: string | null;
  source: string | null;
  page: number;
  progress: number;
  addedAt: string;
  openedAt: string;
}

"use client";

import { use, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Bookmark, Check, List, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import PageLoader from "@/components/custom/PageLoader";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/lib/hooks/useAuth";
import { useBook } from "@/lib/hooks/useBooks";
import { languageCode } from "@/lib/library";
import { useAccess, useMarks, useShelf } from "@/lib/hooks/useReading";
import type { ChapterPage } from "@/lib/types/reading";

const SIZES = [17, 19, 21, 24, 28];

/** Reads and writes this browser's storage, which can be switched off. */
const store = {
  get(key: string) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch {}
  },
};

export default function ReadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, isLoading: userLoading } = useAuth();
  const { data: book, isLoading } = useBook(id);
  const access = useAccess(id);
  const shelf = useShelf();
  const asked = Number(useSearchParams().get("page")); // From a marked page

  if (isLoading || access.isLoading || userLoading || shelf.isLoading) return <Centered><PageLoader label="Opening the book..." /></Centered>;
  if (!book) return <Problem id={id} text="We can’t find that book." />;
  if (!access.data) return <Problem id={id} text="We couldn’t reach this book’s library." retry={access.refetch} />;

  const saved = shelf.shelf.find((entry) => entry.bookId === id);
  if (access.data.kind === "text") {
    const local = Number(store.get(`place:${id}`));
    // A finished book keeps its last page on the shelf, so a second reading starts over.
    const place = saved?.progress === 100 ? (local < saved.page ? local : 1) : saved?.page || local;
    return (
      <TextReader
        id={id}
        title={book.title}
        language={languageCode(book)}
        signedIn={!!user}
        startPage={(asked > 0 && Math.floor(asked)) || place || 1}
        wasFinished={saved?.progress === 100}
      />
    );
  }
  if (access.data.kind === "scan") {
    return <ScanReader id={id} title={book.title} embed={access.data.embed} signedIn={!!user} started={!!saved?.page} />;
  }
  return <Problem id={id} text="This book can’t be opened here." />;
}

const Centered = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-dvh grid place-content-center justify-items-center gap-5 p-6 text-center">{children}</div>
);

function Problem({ id, text, retry }: { id: string; text: string; retry?: () => void }) {
  return (
    <Centered>
      <h1 className="text-3xl">{text}</h1>
      <div className="flex flex-wrap justify-center gap-3">
        {retry && <Button onClick={() => retry()}>Try again</Button>}
        <Button variant="outline" asChild><Link href={`/books/${id}`}>Back to the book</Link></Button>
      </div>
    </Centered>
  );
}

function TextReader({ id, title, language, signedIn, startPage: savedPage, wasFinished }: {
  id: string; title: string; language?: string; signedIn: boolean; startPage: number; wasFinished: boolean;
}) {
  const queryClient = useQueryClient();
  // Until the contents arrive we don't know which chapter holds the saved page.
  const first = useQuery({
    queryKey: ["chapter", id, 0],
    queryFn: () => apiClient.getChapter(id, 0),
    staleTime: Infinity,
  });
  const chapters = first.data?.chapters;
  const [startPage] = useState(savedPage); // Later refreshes must not move an open book
  const [picked, setPicked] = useState<number | null>(null);
  const [resumePage, setResumePage] = useState<number | null>(startPage);
  const holding = chapters ? Math.max(0, chapters.findLastIndex((c) => c.start <= startPage)) : 0;
  const index = picked ?? holding;

  const loadChapter = useCallback((n: number) => ({
    queryKey: ["chapter", id, n],
    queryFn: () => apiClient.getChapter(id, n),
    staleTime: Infinity,
  }), [id]);
  const current = useQuery({ ...loadChapter(index), enabled: !!chapters });
  const isLast = !!chapters && index === chapters.length - 1;

  useEffect(() => {
    if (current.data && !isLast) queryClient.prefetchQuery(loadChapter(index + 1));
  }, [current.data, index, isLast, loadChapter, queryClient]);

  const [size, setSize] = useState(() => Math.min(SIZES.length - 1, Number(store.get("reader:size") ?? 1)));
  const [night, setNight] = useState(() => store.get("reader:night") === "1");
  const [contentsOpen, setContentsOpen] = useState(false);
  const [page, setPage] = useState(startPage);
  const [saveFailed, setSaveFailed] = useState(false);
  const total = chapters ? chapters[chapters.length - 1].start + chapters[chapters.length - 1].pages - 1 : 0;
  const finished = useRef(wasFinished);
  const closed = useRef(false);
  useEffect(() => {
    closed.current = false;
    return () => { closed.current = true; };
  }, []);

  const save = useCallback((at: number, done = false) => {
    if (!total) return;
    if (done) finished.current = true;
    store.set(`place:${id}`, String(at));
    if (!signedIn) return;
    const progress = finished.current ? 100 : Math.min(99, Math.round((at / total) * 100));
    apiClient.savePlace(id, finished.current ? total : at, progress).then(() => {
      setSaveFailed(false);
      // Other pages show the new place; while reading there is no need to refetch the shelf.
      queryClient.invalidateQueries({ queryKey: ["shelf"], refetchType: closed.current ? "active" : "none" });
    }, () => setSaveFailed(true));
  }, [id, queryClient, signedIn, total]);

  // Return to the saved page once its chapter is on screen; any other chapter opens at the top.
  const text = current.data?.html;
  useLayoutEffect(() => {
    if (!text || !chapters) return;
    const { start, pages } = chapters[index];
    const into = resumePage === null ? 0 : Math.max(0, (resumePage - start) / pages);
    window.scrollTo(0, into * (document.documentElement.scrollHeight - innerHeight));
    setPage(resumePage ?? start);
    setResumePage(null);
    // Only when a chapter appears, not when resumePage is cleared.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, index]);

  // Follow the reader down the chapter and keep their place.
  useEffect(() => {
    if (!text || !chapters) return;
    const { start, pages } = chapters[index];
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending: number | null = null;
    const here = () => {
      const room = document.documentElement.scrollHeight - innerHeight;
      return start + Math.min(pages - 1, Math.floor((room > 0 ? scrollY / room : 0) * pages + 0.01));
    };
    const flush = () => {
      clearTimeout(timer);
      if (pending !== null) save(pending);
      pending = null;
    };
    const onScroll = () => {
      pending = here();
      setPage(pending);
      clearTimeout(timer);
      timer = setTimeout(flush, 1200);
    };
    const onHide = () => document.visibilityState === "hidden" && flush();
    const opened = setTimeout(() => { if (pending === null) { pending = here(); flush(); } }, 1200);
    addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearTimeout(opened);
      flush();
      removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [text, index, chapters, save]);

  // The address asked for a marked page only once; a refresh should return to the reader's place.
  useEffect(() => { window.history.replaceState(null, "", location.pathname); }, []);

  const router = useRouter();
  const { marks, markPage, isBusy: marking } = useMarks();
  const myMarks = marks.filter((mark) => mark.bookId === id).map((mark) => mark.page).sort((a, b) => a - b);
  const isMarked = myMarks.includes(page);
  const toggleMark = () => {
    if (!signedIn) {
      toast("Sign in to mark pages.", { action: { label: "Sign in", onClick: () => router.push("/login") } });
      return;
    }
    markPage({ bookId: id, page, marked: !isMarked }).then(
      () => toast.success(isMarked ? `Mark removed from page ${page}.` : `Page ${page} marked.`),
      () => toast.error("We couldn’t mark that page. Please try again.")
    );
  };
  const goToPage = (target: number) => {
    if (!chapters) return;
    const n = Math.max(0, chapters.findLastIndex((c) => c.start <= target));
    setContentsOpen(false);
    if (n === index) {
      const into = (target - chapters[n].start) / chapters[n].pages;
      window.scrollTo(0, into * (document.documentElement.scrollHeight - innerHeight));
    } else {
      setResumePage(target);
      setPicked(n);
    }
  };

  const goTo = useCallback((n: number) => {
    setResumePage(null);
    setPicked(n);
    setContentsOpen(false);
  }, []);

  useEffect(() => {
    if (!chapters) return;
    const onKey = (e: KeyboardEvent) => {
      if (contentsOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" && index < chapters.length - 1) goTo(index + 1);
      if (e.key === "ArrowLeft" && index > 0) goTo(index - 1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [chapters, contentsOpen, goTo, index]);

  const failed = first.isError ? first : current.isError ? current : null;
  if (failed) return <Problem id={id} text="We couldn’t fetch this book just now." retry={failed.refetch} />;
  if (!chapters) return <Centered><PageLoader label="Fetching the pages..." /></Centered>;

  const resize = (step: number) => {
    const next = Math.max(0, Math.min(SIZES.length - 1, size + step));
    const room = document.documentElement.scrollHeight - innerHeight;
    const into = room > 0 ? scrollY / room : 0;
    setSize(next);
    store.set("reader:size", String(next));
    requestAnimationFrame(() => window.scrollTo(0, into * (document.documentElement.scrollHeight - innerHeight)));
  };

  return (
    <div className="nest-reader" data-night={night || undefined}>
      <header>
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/books/${id}`} aria-label="Close the book"><ArrowLeft aria-hidden /></Link>
        </Button>
        <p className="min-w-0 flex-1 truncate font-serif text-lg max-sm:invisible" dir="auto">{title}</p>
        <Button variant="ghost" size="icon" aria-label="Smaller text" disabled={size === 0} onClick={() => resize(-1)}><span className="text-sm">A</span></Button>
        <Button variant="ghost" size="icon" aria-label="Larger text" disabled={size === SIZES.length - 1} onClick={() => resize(1)}><span className="text-xl">A</span></Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={night ? "Day colours" : "Night colours"}
          onClick={() => { setNight(!night); store.set("reader:night", night ? "0" : "1"); }}
        >
          {night ? <Sun aria-hidden /> : <Moon aria-hidden />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={isMarked ? "Remove the mark from this page" : "Mark this page"}
          aria-pressed={isMarked}
          disabled={marking}
          onClick={toggleMark}
        >
          <Bookmark aria-hidden className={isMarked ? "fill-current" : undefined} />
        </Button>
        <Dialog open={contentsOpen} onOpenChange={setContentsOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Contents"><List aria-hidden /></Button>
          </DialogTrigger>
          <DialogContent className="max-h-[80dvh] grid-rows-[auto_auto_minmax(0,1fr)]">
            <DialogHeader>
              <DialogTitle className="text-2xl font-normal">Contents</DialogTitle>
              <DialogDescription>{total} pages in all</DialogDescription>
            </DialogHeader>
            <div className="flex max-h-28 flex-wrap items-center gap-2 overflow-y-auto">
              {myMarks.map((marked) => (
                <Button key={marked} size="sm" variant="outline" onClick={() => goToPage(marked)}>
                  <Bookmark aria-hidden className="fill-current text-primary" /> Page {marked}
                </Button>
              ))}
            </div>
            <ol className="overflow-y-auto -mx-2">
              {chapters.map((chapter, n) => (
                <li key={n}>
                  <button
                    onClick={() => goTo(n)}
                    aria-current={n === index ? "true" : undefined}
                    className="flex w-full cursor-pointer items-baseline gap-4 rounded-lg px-3 py-2.5 text-left hover:bg-secondary aria-[current]:font-semibold aria-[current]:text-primary"
                  >
                    <span className="min-w-0 flex-1" dir="auto">{chapter.title}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">{chapter.start}</span>
                  </button>
                </li>
              ))}
            </ol>
          </DialogContent>
        </Dialog>
        <i style={{ transform: `scaleX(${page / total})` }} aria-hidden />
      </header>

      {current.data ? (
        <Pages key={index} language={language} chapter={current.data} size={SIZES[size]} />
      ) : (
        <div className="min-h-dvh grid place-content-center"><PageLoader label="Turning the page..." /></div>
      )}

      {current.data && (
        <nav aria-label="Chapters">
          <Button variant="outline" size="lg" disabled={index === 0} onClick={() => goTo(index - 1)}><ArrowLeft aria-hidden /> Previous</Button>
          {isLast ? (
            <Button size="lg" asChild>
              <Link href={`/books/${id}`} onClick={() => { save(total, true); toast.success("Finished. It’s on your shelf of read books."); }}>
                <Check aria-hidden /> Finish the book
              </Link>
            </Button>
          ) : (
            <Button size="lg" onClick={() => goTo(index + 1)}>Next chapter <ArrowRight aria-hidden /></Button>
          )}
        </nav>
      )}

      <footer>
        <span>Page {page} of {total}</span>
        <span role="status">
          {saveFailed ? "Not saved. Check your connection." : signedIn ? "Your place is kept" : (
            <><Link href="/login" className="underline underline-offset-4">Sign in</Link> to keep your place</>
          )}
        </span>
        <a href={current.data?.source} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline max-sm:hidden">Text from Project Gutenberg</a>
      </footer>
    </div>
  );
}

/** The server has already reduced this HTML to plain text tags. */
function Pages({ chapter, language, size }: { chapter: ChapterPage; language?: string; size: number }) {
  return <article dir="auto" lang={language} style={{ fontSize: size }} dangerouslySetInnerHTML={{ __html: chapter.html }} />;
}

function ScanReader({ id, title, embed, signedIn, started }: {
  id: string; title: string; embed: string; signedIn: boolean; started: boolean;
}) {
  const { savePlace } = useShelf();
  const marked = useRef(started);
  const [opened, setOpened] = useState(false);

  // Archive.org's viewer doesn't tell us the page, so opening it only marks the book as started.
  useEffect(() => {
    if (!signedIn || marked.current) return;
    marked.current = true;
    savePlace({ bookId: id, page: 1, progress: 1 }).catch(() => {});
  }, [id, savePlace, signedIn]);

  return (
    <div className="flex h-dvh flex-col bg-night text-[#f3e3c8]">
      <header className="flex items-center gap-3 px-3 py-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/books/${id}`} aria-label="Close the book"><ArrowLeft aria-hidden /></Link>
        </Button>
        <p className="min-w-0 flex-1 truncate font-serif text-lg" dir="auto">{title}</p>
        {signedIn && (
          <Button
            size="sm"
            className="bg-gold text-foreground hover:bg-[#f3d59a]"
            onClick={() => savePlace({ bookId: id, page: 1, progress: 100 }).then(
              () => toast.success("Marked as finished."),
              () => toast.error("We couldn’t save that. Please try again.")
            )}
          >
            <Check aria-hidden /> Finished
          </Button>
        )}
      </header>
      <div className="relative flex-1">
        {!opened && <div className="absolute inset-0 grid place-content-center [&_*]:text-[#f3e3c8]"><PageLoader label="Unrolling the scan..." /></div>}
        <iframe src={embed} title={title} allowFullScreen onLoad={() => setOpened(true)} className="relative h-full w-full border-0" />
      </div>
    </div>
  );
}

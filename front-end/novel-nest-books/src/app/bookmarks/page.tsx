"use client";

import Link from "next/link";
import { Bookmark, X } from "lucide-react";
import { toast } from "sonner";
import BookCover from "@/components/custom/BookCover";
import { Button } from "@/components/ui/button";
import PageTitle from "@/components/custom/PageTitle";
import ShelfCard from "@/components/custom/ShelfCard";
import ShelfGate from "@/components/custom/ShelfGate";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isFinished, isReading, isSaved, useMarks, useShelf } from "@/lib/hooks/useReading";

const TABS = [
  { id: "all", label: "All", filter: () => true, empty: "" },
  { id: "reading", label: "Reading", filter: isReading, empty: "You have no book open at the moment." },
  { id: "saved", label: "Saved", filter: isSaved, empty: "Nothing saved for later. Use “Save for later” on any book." },
  { id: "finished", label: "Finished", filter: isFinished, empty: "Books you finish will stand here." },
];

export default function BookmarksPage() {
  const { shelf } = useShelf();
  const { marks, markPage, isBusy } = useMarks();

  return (
    <>
      <PageTitle title="Bookmarks" icon={<Bookmark />} room="bookmarks" note="Every book you’ve opened or saved, at the page you left it." />
      <ShelfGate empty="Your shelf is empty. Open a book, or save one for later, and it will stand here." hasMore={marks.length > 0}>
        <Tabs defaultValue="all">
          <TabsList className="mb-6 max-w-full overflow-x-auto">
            {TABS.map(({ id, label, filter }) => (
              <TabsTrigger key={id} value={id} className="cursor-pointer">
                {label} <span className="tabular-nums text-muted-foreground">{shelf.filter(filter).length}</span>
              </TabsTrigger>
            ))}
            <TabsTrigger value="pages" className="cursor-pointer">
              Marked pages <span className="tabular-nums text-muted-foreground">{marks.length}</span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="pages">
            {marks.length ? (
              <ul className="divide-y rounded-2xl border bg-card">
                {marks.map(({ bookId, page, title, author, coverImage }) => (
                  <li key={`${bookId}-${page}`} className="flex items-center gap-2 pr-3">
                    <Link href={`/books/${bookId}/read?page=${page}`} className="group flex min-w-0 flex-1 items-center gap-4 p-4">
                      <BookCover title={title} author={author} src={coverImage} className="w-12 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-serif text-lg leading-snug line-clamp-2 group-hover:text-primary" dir="auto">{title}</span>
                        <span className="block text-sm text-muted-foreground line-clamp-1" dir="auto">{author}</span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-primary">Page {page}</span>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove the mark on page ${page} of ${title}`}
                      disabled={isBusy}
                      onClick={() => markPage({ bookId, page, marked: false }).catch(() => toast.error("We couldn’t do that. Please try again."))}
                    >
                      <X aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-16 text-center text-lg text-muted-foreground">No marked pages yet. Tap the ribbon at the top while you read.</p>
            )}
          </TabsContent>
          {TABS.map(({ id, filter, empty }) => {
            const books = shelf.filter(filter);
            return (
              <TabsContent key={id} value={id}>
                {books.length ? (
                  <div className="nest-stagger grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {books.map((book) => <ShelfCard key={book.bookId} book={book} />)}
                  </div>
                ) : (
                  <p className="py-16 text-center text-lg text-muted-foreground">{empty}</p>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      </ShelfGate>
    </>
  );
}

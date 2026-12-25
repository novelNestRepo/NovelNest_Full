"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { isFinished, isSaved, pagesRead, useShelf } from "@/lib/hooks/useReading";
import type { ShelfBook } from "@/lib/types/reading";
import BookCover from "./BookCover";

/** Where the reader is. Scans can't report a page, so they only say "Started". */
export const placeText = (book: ShelfBook) =>
  isFinished(book) ? (pagesRead(book) ? `Finished, ${book.page} pages` : "Finished") : isSaved(book) ? "Not started" : book.source === "Project Gutenberg" ? `Page ${book.page}, ${book.progress}% read` : "Started";

export default function ShelfCard({ book }: { book: ShelfBook }) {
  const { remove, isBusy } = useShelf();
  const measured = book.source === "Project Gutenberg" && !isSaved(book) && !isFinished(book);

  return (
    <Card className="relative flex-row gap-5 p-5">
      <Link href={`/books/${book.bookId}`} aria-label={book.title} className="w-24 shrink-0 self-start">
        <BookCover title={book.title} author={book.author} src={book.coverImage} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="pr-8 text-lg leading-snug line-clamp-2" dir="auto">{book.title}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1" dir="auto">{book.author}</p>
        <div className="mt-auto space-y-3 pt-3">
          {measured && <Progress value={book.progress} className="h-1.5" aria-label={`${book.progress}% read`} />}
          <p className="text-sm">{placeText(book)}</p>
          <Button size="sm" variant={isFinished(book) ? "outline" : "default"} asChild>
            <Link href={isSaved(book) ? `/books/${book.bookId}` : `/books/${book.bookId}/read`}>
              {isFinished(book) ? "Open again" : isSaved(book) ? "Open" : "Continue"}
            </Link>
          </Button>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-2 top-2"
        aria-label={`Take ${book.title} off your shelf`}
        disabled={isBusy}
        onClick={() => remove(book.bookId).then(
          () => toast.success("Taken off your shelf."),
          () => toast.error("We couldn’t do that. Please try again.")
        )}
      >
        <X aria-hidden />
      </Button>
    </Card>
  );
}

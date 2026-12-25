"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, BookOpen, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/hooks/useAuth";
import { isFinished, isReading, isSaved, useAccess, useShelf } from "@/lib/hooks/useReading";
import type { LibraryBook } from "@/lib/library";
import { placeText } from "./ShelfCard";

const ELSEWHERE = {
  borrow: { note: "This one is a library loan. You need a free account there to borrow it.", action: "Borrow it from" },
  catalogue: { note: "This book is kept by another library.", action: "Find it at" },
  none: { note: "There is no free copy to read online. This link only describes the book.", action: "See it at" },
};

export default function BookActions({ book }: { book: LibraryBook }) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { data: access, isLoading, isError, refetch } = useAccess(book.id);
  const { shelf, savePlace, remove, isBusy } = useShelf();
  const mine = shelf.find((entry) => entry.bookId === book.id);
  const failed = () => toast.error("We couldn’t save that. Please try again.");

  const toggleSaved = () => {
    if (!isAuthenticated) return router.push("/login");
    if (mine) return remove(book.id).then(() => toast.success("Taken off your shelf."), failed);
    return savePlace({ bookId: book.id, page: 0, progress: 0 }).then(() => toast.success("Saved for later."), failed);
  };

  return (
    <div className="space-y-4">
      {isLoading ? (
        <Button size="lg" className="w-full h-14" disabled>Finding a copy...</Button>
      ) : isError || !access ? (
        <Button size="lg" className="w-full h-14" onClick={() => refetch()}>Couldn&rsquo;t check. Try again</Button>
      ) : access.kind === "text" || access.kind === "scan" ? (
        <Button size="lg" className="w-full h-14" asChild>
          <Link href={`/books/${book.id}/read`}>
            <BookOpen aria-hidden /> {!mine || isSaved(mine) ? "Start reading" : isFinished(mine) ? "Read again" : "Continue reading"}
          </Link>
        </Button>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{ELSEWHERE[access.kind].note}</p>
          {access.url && (
            <Button size="lg" variant="outline" className="w-full h-14 whitespace-normal" asChild>
              <a href={access.url} target="_blank" rel="noopener noreferrer">
                {ELSEWHERE[access.kind].action} {book.source || "the source"} <ExternalLink aria-hidden />
              </a>
            </Button>
          )}
        </>
      )}
      {mine && !isSaved(mine) && (
        <div className="space-y-2 text-sm">
          {isReading(mine) && mine.source === "Project Gutenberg" && <Progress value={mine.progress} className="h-1.5" aria-label={`${mine.progress}% read`} />}
          <p>{placeText(mine)}</p>
        </div>
      )}
      {(!mine || isSaved(mine)) && (
        <Button variant="outline" size="lg" className="w-full" onClick={toggleSaved} disabled={isBusy} aria-pressed={!!mine}>
          {mine ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />} {mine ? "Saved for later" : "Save for later"}
        </Button>
      )}
    </div>
  );
}

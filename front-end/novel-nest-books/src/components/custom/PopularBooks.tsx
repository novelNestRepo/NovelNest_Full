"use client";

import Link from "next/link";
import { useBooks } from "@/lib/hooks/useBooks";
import { picksForToday, type LibraryBook } from "@/lib/library";
import BookCover from "./BookCover";
import PageLoader from "./PageLoader";

export default function PopularBooks() {
  const { books, isLoading } = useBooks();
  const popular = picksForToday(books as LibraryBook[]);

  return (
    <section>
      <div className="flex justify-between items-baseline mb-6">
        <h2 className="text-3xl tracking-tight">Open one tonight</h2>
        <Link href="/books" className="text-sm font-semibold text-primary hover:underline underline-offset-4">
          See all books
        </Link>
      </div>

      {isLoading ? (
        <PageLoader label="Fetching the books..." />
      ) : (
        <>
          <div className="nest-stagger flex items-end gap-5 md:gap-7 px-3 pt-2 overflow-x-auto [scrollbar-width:none]">
            {popular.map((book) => (
              <Link
                key={book.id}
                href={`/books/${book.id}`}
                aria-label={book.title}
                className="w-32 shrink-0 md:w-auto md:flex-1 md:max-w-48"
              >
                <BookCover title={book.title} author={book.author} src={book.coverImage} />
              </Link>
            ))}
            {popular.length === 0 && (
              <p className="py-16 mx-auto text-muted-foreground">The shelf is empty for now.</p>
            )}
          </div>
          <div className="nest-plank" aria-hidden />
        </>
      )}
    </section>
  );
}

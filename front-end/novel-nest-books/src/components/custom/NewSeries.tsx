"use client";

import Link from "next/link";
import { useBooks } from "@/lib/hooks/useBooks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import BookCover from "./BookCover";

export default function NewSeries() {
  const { books } = useBooks();
  const book: any = books[books.length - 1];
  if (!book) return null;

  return (
    <section>
      <h2 className="text-3xl tracking-tight mb-6">Just shelved</h2>
      <Card className="flex-row gap-6 md:gap-8 p-6 md:p-8">
        <BookCover
          title={book.title}
          author={book.author}
          src={book.coverImage || book.coverUrl}
          className="w-28 md:w-36 shrink-0 self-start"
        />
        <div className="min-w-0">
          <h3 className="text-2xl leading-snug" dir="auto">{book.title}</h3>
          <p className="text-muted-foreground mt-1">{book.author}</p>
          {book.description && <p className="mt-3 line-clamp-3 leading-relaxed max-w-prose">{book.description}</p>}
          <Button variant="outline" className="mt-5" asChild>
            <Link href={`/books/${book.id}`}>Take a look</Link>
          </Button>
        </div>
      </Card>
    </section>
  );
}

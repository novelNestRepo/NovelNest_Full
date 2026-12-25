"use client";

import Link from "next/link";
import { Clock } from "lucide-react";
import BookCover from "@/components/custom/BookCover";
import PageTitle from "@/components/custom/PageTitle";
import { placeText } from "@/components/custom/ShelfCard";
import ShelfGate from "@/components/custom/ShelfGate";
import { Card, CardContent } from "@/components/ui/card";
import { isFinished, isReading, isSaved, pagesRead, useShelf } from "@/lib/hooks/useReading";
import type { ShelfBook } from "@/lib/types/reading";

const dayOf = (book: ShelfBook) =>
  new Date(book.openedAt).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export default function History() {
  const { shelf } = useShelf();
  const opened = shelf.filter((book) => !isSaved(book));
  const days = new Map<string, ShelfBook[]>();
  for (const book of opened) days.set(dayOf(book), [...(days.get(dayOf(book)) ?? []), book]);
  const totals = [
    { label: "Pages read", value: shelf.reduce((sum, book) => sum + pagesRead(book), 0) },
    { label: "Open right now", value: shelf.filter(isReading).length },
    { label: "Finished", value: shelf.filter(isFinished).length },
    { label: "Saved for later", value: shelf.filter(isSaved).length },
  ];

  return (
    <>
      <PageTitle title="Reading history" icon={<Clock />} room="history" note="The books you’ve opened, by the day you last read them." />
      <ShelfGate empty="No reading yet. The first book you open will start your history.">
        <div className="mb-10 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          {totals.map(({ label, value }) => (
            <Card key={label}>
              <CardContent className="px-4 md:px-6">
                <p className="font-serif text-4xl md:text-5xl text-primary">{value.toLocaleString("en")}</p>
                <p className="mt-1 text-sm md:text-base text-muted-foreground">{label}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="space-y-10">
          {[...days].map(([day, books]) => (
            <section key={day}>
              <h2 className="mb-3 text-2xl">{day}</h2>
              <ul className="divide-y rounded-2xl border bg-card">
                {books.map((book) => (
                  <li key={book.bookId}>
                    <Link href={`/books/${book.bookId}`} className="group flex items-center gap-4 p-4">
                      <BookCover title={book.title} author={book.author} src={book.coverImage} className="w-12 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-serif text-lg leading-snug line-clamp-2 group-hover:text-primary" dir="auto">{book.title}</span>
                        <span className="block text-sm text-muted-foreground line-clamp-1" dir="auto">{book.author}</span>
                      </span>
                      <span className="shrink-0 max-w-28 text-right text-sm sm:max-w-none">{placeText(book)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </ShelfGate>
    </>
  );
}

"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import NewSeries from "@/components/custom/NewSeries";
import PopularBooks from "@/components/custom/PopularBooks";
import ReaderFriends from "@/components/custom/ReaderFriends";
import ReadingSchedule from "@/components/custom/ReadingSchedule";
import { useAuth } from "@/lib/hooks/useAuth";
import { useBooks } from "@/lib/hooks/useBooks";
import { isReading, useShelf } from "@/lib/hooks/useReading";
import { picksForToday, type LibraryBook } from "@/lib/library";
import { placeText } from "@/components/custom/ShelfCard";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardView() {
  const { user } = useAuth();
  const { books } = useBooks();
  const { shelf } = useShelf();
  const open = shelf.find(isReading);
  const featured = picksForToday(books as LibraryBook[], 1)[0];
  const name = user?.name?.split(" ")[0];

  return (
    <div className="nest-page space-y-12">
      <section className="nest-nook">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/candle.webp" alt="A woman reading by candlelight" />
        <div>
          <h1>
            {greeting()}
            {name && <>, <span dir="auto">{name}</span></>}
          </h1>
          <p className="mt-4 mb-7 text-lg text-[#f3e3c8]">
            {open ? (
              <>You left <strong className="font-semibold text-gold" dir="auto">{open.title}</strong> open. {placeText(open)}.</>
            ) : featured ? (
              <>Today&rsquo;s pick is <strong className="font-semibold text-gold" dir="auto">{featured.title}</strong>{featured.author && <> by {featured.author}</>}.</>
            ) : (
              "The candle is lit and the chair is free."
            )}
          </p>
          <Button size="lg" className="bg-[#fbf5e8] text-foreground hover:bg-gold hover:text-foreground" asChild>
            <Link href={open ? `/books/${open.bookId}/read` : featured ? `/books/${featured.id}` : "/books"}>
              {open ? "Continue reading" : featured ? "Start reading" : "Browse the books"} <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </section>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_340px] gap-12">
        <div className="space-y-14 min-w-0">
          <PopularBooks />
          <NewSeries />
        </div>
        <aside className="space-y-12">
          <ReadingSchedule />
          <ReaderFriends />
        </aside>
      </div>
    </div>
  );
}

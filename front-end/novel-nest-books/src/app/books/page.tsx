"use client";

import React, { Suspense, useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import BookCover from "@/components/custom/BookCover";
import PageLoader from "@/components/custom/PageLoader";
import PageTitle from "@/components/custom/PageTitle";
import { isStaff } from "@/components/custom/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import { useBooks } from "@/lib/hooks/useBooks";
import { byLevel, gradeOf, languageOf, opensHere, withoutRepeats, type LibraryBook } from "@/lib/library";

const LANGUAGES = ["All", "Arabic", "English", "German", "Other"];
const SHELF_LENGTH = 40;

function Library() {
  const query = useSearchParams().get("q") ?? "";
  const { user } = useAuth();
  const { books, isLoading, error } = useBooks();
  const [searchQuery, setSearchQuery] = useState(query);
  const [language, setLanguage] = useState("All");
  const [hereOnly, setHereOnly] = useState(true);
  const [shown, setShown] = useState(SHELF_LENGTH);
  const wanted = useDeferredValue(searchQuery).trim().toLowerCase();

  // The header search lands here with ?q=
  useEffect(() => setSearchQuery(query), [query]);
  useEffect(() => setShown(SHELF_LENGTH), [wanted, language, hereOnly]);

  const unique = useMemo(() => withoutRepeats(books as LibraryBook[]), [books]);
  const matches = useMemo(
    () => {
      const found = unique.filter((book) =>
        (language === "All" || languageOf(book) === language) &&
        (!wanted || book.title?.toLowerCase().includes(wanted) || book.author?.toLowerCase().includes(wanted))
      );
      return language === "German" ? found.sort(byLevel) : found;
    },
    [unique, language, wanted]
  );
  const visible = hereOnly ? matches.filter(opensHere) : matches;
  const elsewhere = matches.length - visible.length;

  if (isLoading) return <PageLoader label="Fetching the books..." />;
  if (error) return <p className="py-20 text-center text-lg text-muted-foreground">We couldn&rsquo;t reach the shelves. Please refresh in a moment.</p>;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" aria-hidden />
          <Input
            aria-label="Filter by title or author"
            placeholder="Title or author"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div role="group" aria-label="Language" className="flex gap-1 rounded-xl bg-muted p-1">
          {LANGUAGES.map((name) => (
            <button
              key={name}
              aria-pressed={language === name}
              onClick={() => setLanguage(name)}
              className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium transition-colors aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm"
            >
              {name}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 py-2 text-sm font-medium">
          <input type="checkbox" checked={hereOnly} onChange={(e) => setHereOnly(e.target.checked)} className="size-4 accent-primary" />
          Only books that open here
        </label>
        {isStaff(user?.role) && (
          <Button className="ml-auto" asChild><Link href="/admin"><Plus aria-hidden /> Add books</Link></Button>
        )}
      </div>

      <p className="mb-6 text-sm text-muted-foreground" role="status">
        {visible.length.toLocaleString("en")} {visible.length === 1 ? "book" : "books"}
        {language === "German" && visible.some(gradeOf) && ", easiest first. B1 is a comfortable start; B1+ asks a little more."}
      </p>

      <div className="nest-stagger grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 md:gap-x-9 gap-y-10">
        {visible.slice(0, shown).map((book) => (
          <Link key={book.id} href={`/books/${book.id}`} className="group block">
            <BookCover title={book.title} author={book.author} src={book.coverImage} />
            <h2 className="mt-5 text-lg leading-snug line-clamp-2 group-hover:text-primary transition-colors" dir="auto">
              {book.title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground line-clamp-1" dir="auto">{book.author}</p>
            {gradeOf(book) && <p className="mt-1 text-sm font-medium text-primary">German {gradeOf(book)!.level}</p>}
          </Link>
        ))}
      </div>

      <div className="grid justify-items-center gap-4 py-12 text-center">
        {visible.length === 0 && (
          <p className="text-lg text-muted-foreground">
            {elsewhere ? "None of the books that open here match." : "Nothing on the shelves matches that. Try another title or author."}
          </p>
        )}
        {visible.length > shown && (
          <Button variant="outline" size="lg" onClick={() => setShown(shown + SHELF_LENGTH)}>Show more books</Button>
        )}
        {elsewhere > 0 && visible.length <= shown && (
          <Button variant="outline" onClick={() => setHereOnly(false)}>
            Show {elsewhere} more from other libraries
          </Button>
        )}
      </div>
    </>
  );
}

export default function Books() {
  return (
    <>
      <PageTitle title="The library" icon={<BookOpen />} room="books" note="Arabic, English and German, free to read. Climb the ladder and pick one." />
      <Suspense fallback={<PageLoader />}>
        <Library />
      </Suspense>
    </>
  );
}

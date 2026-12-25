"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import BookCover from "@/components/custom/BookCover";
import PageLoader from "@/components/custom/PageLoader";
import PageTitle from "@/components/custom/PageTitle";
import { useBooks } from "@/lib/hooks/useBooks";

function Library() {
  const query = useSearchParams().get("q") ?? "";
  const [searchQuery, setSearchQuery] = useState(query);
  const { books, isLoading, isCreating } = useBooks();

  // The header search lands here with ?q=
  useEffect(() => setSearchQuery(query), [query]);

  const filteredBooks = books.filter(
    (book: any) =>
      book.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) return <PageLoader label="Fetching the books..." />;

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between gap-3 mb-8">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" aria-hidden />
          <Input
            aria-label="Filter by title or author"
            placeholder="Title or author"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button className="h-11" disabled={isCreating}>
          <Plus aria-hidden />
          {isCreating ? "Adding..." : "Add Book"}
        </Button>
      </div>

      {filteredBooks.length === 0 ? (
        <p className="py-20 text-center text-lg text-muted-foreground">
          {searchQuery ? "Nothing on the shelves matches that. Try another title or author." : "The shelves are empty for now."}
        </p>
      ) : (
        <div className="nest-stagger grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 md:gap-x-9 gap-y-10">
          {filteredBooks.map((book: any) => (
            <Link key={book.id} href={`/books/${book.id}`} className="group block">
              <BookCover title={book.title} author={book.author} src={book.coverImage || book.cover_url || book.coverUrl} />
              <h2 className="mt-5 text-lg leading-snug line-clamp-2 group-hover:text-primary transition-colors" dir="auto">
                {book.title}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground line-clamp-1" dir="auto">{book.author}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export default function Books() {
  return (
    <>
      <PageTitle title="The library" icon={<BookOpen />} room="books" note="Arabic and English, free to read. Climb the ladder and pick one." />
      <Suspense fallback={<PageLoader />}>
        <Library />
      </Suspense>
    </>
  );
}

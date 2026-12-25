"use client";

import { Bookmark } from "lucide-react";
import PageTitle from "@/components/custom/PageTitle";
import ShelfCard from "@/components/custom/ShelfCard";
import ShelfGate from "@/components/custom/ShelfGate";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isFinished, isReading, isSaved, useShelf } from "@/lib/hooks/useReading";

const TABS = [
  { id: "all", label: "All", filter: () => true, empty: "" },
  { id: "reading", label: "Reading", filter: isReading, empty: "You have no book open at the moment." },
  { id: "saved", label: "Saved", filter: isSaved, empty: "Nothing saved for later. Use “Save for later” on any book." },
  { id: "finished", label: "Finished", filter: isFinished, empty: "Books you finish will stand here." },
];

export default function BookmarksPage() {
  const { shelf } = useShelf();

  return (
    <>
      <PageTitle title="Bookmarks" icon={<Bookmark />} room="bookmarks" note="Every book you’ve opened or saved, at the page you left it." />
      <ShelfGate empty="Your shelf is empty. Open a book, or save one for later, and it will stand here.">
        <Tabs defaultValue="all">
          <TabsList className="mb-6 max-w-full overflow-x-auto">
            {TABS.map(({ id, label, filter }) => (
              <TabsTrigger key={id} value={id} className="cursor-pointer">
                {label} <span className="tabular-nums text-muted-foreground">{shelf.filter(filter).length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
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

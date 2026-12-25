"use client";

import React, { use } from "react";
import { useRouter } from "next/navigation";
import BookCover from "@/components/custom/BookCover";
import PageLoader from "@/components/custom/PageLoader";
import { ArrowLeft, BookOpen, Clock, Globe, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useBook } from "@/lib/hooks/useBooks";
import { toast } from "sonner";

export default function BookDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { data: book, isLoading, error } = useBook(resolvedParams.id);

  if (isLoading) return <PageLoader label="Taking it off the shelf..." />;

  if (error || !book) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <Info className="w-12 h-12 text-destructive" />
        <h2 className="text-2xl">We can&rsquo;t find that book</h2>
        <Button variant="outline" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    );
  }

  const handleStartReading = () => {
    if (book.pdfUrl) {
      window.open(book.pdfUrl, "_blank", "noopener,noreferrer");
    } else {
      toast.error("Sorry, reading material is not available for this book yet.");
    }
  };

  return (
    <div>
      <div className="mb-6">
        <Button
          variant="ghost"
          className="gap-2 -ml-4 text-muted-foreground hover:text-foreground"
          onClick={() => router.back()}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Books
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] gap-10 lg:gap-16">
        {/* Cover and Actions (Left Col) */}
        <div className="w-full max-w-[240px] md:max-w-none mx-auto space-y-8">
          <BookCover title={book.title} author={book.author} src={book.coverImage || book.coverUrl} />

          <Button
            size="lg"
            className="w-full h-14"
            onClick={handleStartReading}
          >
            <BookOpen className="w-5 h-5" />
            {book.pdfUrl ? "Start Reading" : "Preview Unavailable"}
          </Button>
        </div>

        {/* Details (Right Col) */}
        <div className="space-y-8">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge variant="secondary" className="capitalize">
                {book.language === "ar" ? "Arabic" : book.language || "Unknown Language"}
              </Badge>
              {book.source && (
                <Badge variant="outline" className="text-muted-foreground">
                  Source: {book.source}
                </Badge>
              )}
            </div>
            <h1 className="text-4xl md:text-6xl leading-[1.05] tracking-tight" dir="auto">
              {book.title}
            </h1>
            <p className="text-xl text-muted-foreground">{book.author}</p>
          </div>

          <Card className="py-2">
            <CardContent className="p-6">
              <h2 className="text-2xl mb-3">About this book</h2>
              <p className="leading-relaxed whitespace-pre-line max-w-prose" dir="auto">
                {book.description || "No description provided for this book."}
              </p>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Globe className="w-4 h-4" />
                <span>Language</span>
              </div>
              <p className="font-medium uppercase">{book.language || "N/A"}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Clock className="w-4 h-4" />
                <span>Added</span>
              </div>
              <p className="font-medium" suppressHydrationWarning>
                {book.createdAt ? new Date(book.createdAt).toLocaleDateString() : "Recently"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

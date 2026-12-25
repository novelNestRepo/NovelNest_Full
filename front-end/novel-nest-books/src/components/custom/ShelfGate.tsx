"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/useAuth";
import { useShelf } from "@/lib/hooks/useReading";
import PageLoader from "./PageLoader";

/** Shows its content once the shelf has loaded, and says what to do when there is nothing to show. */
export default function ShelfGate({ empty, hasMore = false, children }: { empty: string; hasMore?: boolean; children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { shelf, isLoading, isError, retry } = useShelf();

  if (isLoading) return <PageLoader label="Finding your books..." />;
  if (isAuthenticated && !isError && (shelf.length || hasMore)) return children;
  return (
    <div className="grid justify-items-center gap-5 py-16 text-center">
      <p className="max-w-md text-lg text-muted-foreground">
        {!isAuthenticated ? "Sign in and your books will be waiting here." : isError ? "We couldn’t load your shelf." : empty}
      </p>
      {isError ? (
        <Button onClick={() => retry()}>Try again</Button>
      ) : (
        <Button asChild><Link href={isAuthenticated ? "/books" : "/login"}>{isAuthenticated ? "Browse the library" : "Sign in"}</Link></Button>
      )}
    </div>
  );
}

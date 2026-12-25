import { Book } from "@/lib/types";
import { Card } from "../ui/card";
import BookCover from "./BookCover";

export default function BookCard({
  title,
  author,
  coverUrl,
  pageNumber,
  dateBookmarked,
  note,
  favorite = false,
  description,
  pdfUrl,
}: Book) {
  return (
    <Card className="flex-row gap-5 p-5">
      <BookCover title={title} author={author} src={coverUrl} className="w-24 shrink-0 self-start" />
      <div className="flex-1 min-w-0 flex flex-col">
        <h3 className="text-lg leading-snug line-clamp-2" dir="auto">{title}</h3>
        <p className="text-sm text-muted-foreground mt-0.5">{author}</p>
        {description && <p className="text-sm text-muted-foreground line-clamp-3 mt-2">{description}</p>}
        {note && <p className="text-sm mt-2 line-clamp-3">{note}</p>}

        <div className="flex flex-wrap items-center gap-2 mt-auto pt-3 text-xs font-medium">
          {pageNumber && (
            <span className="bg-primary/10 text-primary py-1 px-2.5 rounded-full">Page {pageNumber}</span>
          )}
          {favorite && (
            <span className="bg-gold/40 text-honey py-1 px-2.5 rounded-full">Favorite</span>
          )}
          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="bg-secondary hover:bg-primary hover:text-primary-foreground py-1 px-2.5 rounded-full transition-colors"
            >
              Read book
            </a>
          )}
        </div>
        {note && dateBookmarked && (
          <p className="text-xs text-muted-foreground mt-2">Bookmarked {dateBookmarked.toString()}</p>
        )}
      </div>
    </Card>
  );
}

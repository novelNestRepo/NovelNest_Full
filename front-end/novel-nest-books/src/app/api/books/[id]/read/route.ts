import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { books } from '@/db/schema';
import { getAccess, getChapters } from '@/lib/reading-server';

export const maxDuration = 45;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const cached = (seconds: number) => ({
  headers: { 'Cache-Control': `public, s-maxage=${seconds}, stale-while-revalidate=604800` },
});

/** Without ?chapter: how the book can be read. With it: that chapter and the contents list. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const book = UUID.test(id) && (await db.query.books.findFirst({ where: eq(books.id, id) }));
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const access = await getAccess(book);
    const wanted = new URL(request.url).searchParams.get('chapter');
    if (wanted === null || access.kind !== 'text') return NextResponse.json(access, cached(86_400));

    const chapters = await getChapters(access.id);
    const chapter = chapters[Number(wanted)];
    if (!chapter) return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });
    return NextResponse.json(
      {
        kind: 'text',
        html: chapter.html,
        chapters: chapters.map(({ title, start, pages }) => ({ title, start, pages })),
        source: `https://www.gutenberg.org/ebooks/${access.id}`,
      },
      cached(2_592_000)
    );
  } catch (error) {
    console.error('Open book error:', error);
    return NextResponse.json({ error: "We couldn't fetch this book just now. Please try again." }, { status: 502 });
  }
}

import { NextResponse } from 'next/server';
import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookmarks, books } from '@/db/schema';
import { getRequestUser } from '@/lib/auth-server';

// A row without progress is a page the reader marked. The row with progress is their place in the book.

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Every page the signed-in reader has marked. */
export async function GET(request: Request) {
  try {
    const user = await getRequestUser(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const marks = await db
      .select({ bookId: books.id, title: books.title, author: books.author, coverImage: books.coverImage, page: bookmarks.page, markedAt: bookmarks.createdAt })
      .from(bookmarks)
      .innerJoin(books, eq(bookmarks.bookId, books.id))
      .where(and(eq(bookmarks.userId, user.id), isNull(bookmarks.progress)))
      .orderBy(desc(bookmarks.createdAt), asc(bookmarks.page));
    return NextResponse.json(marks);
  } catch (error) {
    console.error('Fetch marked pages error:', error);
    return NextResponse.json({ error: 'Failed to fetch your marked pages' }, { status: 500 });
  }
}

/** Marks a page, or takes the mark away. */
export async function PUT(request: Request) {
  try {
    const user = await getRequestUser(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { bookId, page, marked } = await request.json().catch(() => ({}));
    if (!UUID.test(bookId) || !Number.isInteger(page) || page < 1 || page > 100_000 || typeof marked !== 'boolean') {
      return NextResponse.json({ error: 'Invalid page' }, { status: 400 });
    }
    const book = await db.query.books.findFirst({ where: eq(books.id, bookId), columns: { id: true } });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    await db.transaction(async (tx) => {
      // Take turns, and clear first, so a page can never be marked twice.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${user.id + bookId}))`);
      await tx.delete(bookmarks).where(and(eq(bookmarks.userId, user.id), eq(bookmarks.bookId, bookId), eq(bookmarks.page, page), isNull(bookmarks.progress)));
      if (marked) await tx.insert(bookmarks).values({ userId: user.id, bookId, page, progress: null });
    });
    return NextResponse.json({ bookId, page, marked });
  } catch (error) {
    console.error('Mark page error:', error);
    return NextResponse.json({ error: 'Failed to mark the page' }, { status: 500 });
  }
}

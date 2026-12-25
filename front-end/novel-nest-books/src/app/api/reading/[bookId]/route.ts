import { NextResponse } from 'next/server';
import { and, eq, isNotNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookmarks, books } from '@/db/schema';
import { getRequestUser } from '@/lib/auth-server';

type Context = { params: Promise<{ bookId: string }> };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const inRange = (value: unknown, max: number) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

/** Puts a book on the shelf, or moves the reader's place in it. Page 0 means saved but not started. */
export async function PUT(request: Request, { params }: Context) {
  try {
    const user = await getRequestUser(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { bookId } = await params;
    const { page, progress } = await request.json().catch(() => ({}));
    if (!UUID.test(bookId) || !inRange(page, 100_000) || !inRange(progress, 100)) {
      return NextResponse.json({ error: 'Invalid reading place' }, { status: 400 });
    }
    const book = await db.query.books.findFirst({ where: eq(books.id, bookId), columns: { id: true } });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const mine = and(eq(bookmarks.userId, user.id), eq(bookmarks.bookId, bookId), isNotNull(bookmarks.progress));
    const place = await db.transaction(async (tx) => {
      // The table has no unique key, so two saves at once must take turns.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${user.id + bookId}))`);
      const [moved] = await tx.update(bookmarks).set({ page, progress, updatedAt: new Date() }).where(mine).returning();
      return moved ?? (await tx.insert(bookmarks).values({ userId: user.id, bookId, page, progress }).returning())[0];
    });
    return NextResponse.json(place);
  } catch (error) {
    console.error('Save place error:', error);
    return NextResponse.json({ error: 'Failed to save your place' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    const user = await getRequestUser(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { bookId } = await params;
    if (!UUID.test(bookId)) return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    await db.delete(bookmarks).where(
      and(eq(bookmarks.userId, user.id), eq(bookmarks.bookId, bookId), isNotNull(bookmarks.progress)) // Marked pages stay
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Remove from shelf error:', error);
    return NextResponse.json({ error: 'Failed to remove the book' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { and, desc, eq, isNotNull } from 'drizzle-orm';
import { db } from '@/db';
import { bookmarks, books } from '@/db/schema';
import { getRequestUser } from '@/lib/auth-server';

/** Everything on the signed-in reader's shelf, last opened first. */
export async function GET(request: Request) {
  try {
    const user = await getRequestUser(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const shelf = await db
      .select({
        bookId: books.id,
        title: books.title,
        author: books.author,
        coverImage: books.coverImage,
        source: books.source,
        page: bookmarks.page,
        progress: bookmarks.progress,
        addedAt: bookmarks.createdAt,
        openedAt: bookmarks.updatedAt,
      })
      .from(bookmarks)
      .innerJoin(books, eq(bookmarks.bookId, books.id))
      .where(and(eq(bookmarks.userId, user.id), isNotNull(bookmarks.progress)))
      .orderBy(desc(bookmarks.updatedAt));
    return NextResponse.json(shelf);
  } catch (error) {
    console.error('Fetch shelf error:', error);
    return NextResponse.json({ error: 'Failed to fetch your shelf' }, { status: 500 });
  }
}

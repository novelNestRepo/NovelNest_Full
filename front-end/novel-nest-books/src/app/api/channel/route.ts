import { NextResponse } from 'next/server';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { channels } from '@/db/schema';
import { getRequestUser } from '@/lib/auth-server';

/** Open voice rooms, newest first. */
export async function GET(request: Request) {
  try {
    if (!(await getRequestUser(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const rooms = await db
      .select({ id: channels.id, name: channels.name, description: channels.description })
      .from(channels)
      .where(and(eq(channels.type, 'voice'), eq(channels.isPrivate, false), isNull(channels.communityId)))
      .orderBy(desc(channels.createdAt))
      .limit(50);
    return NextResponse.json(rooms);
  } catch (error) {
    console.error('Fetch voice rooms error:', error);
    return NextResponse.json({ error: 'Failed to fetch voice rooms' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (!name || name.length > 60 || description.length > 200) {
      return NextResponse.json({ error: 'Give the room a name of up to 60 letters.' }, { status: 400 });
    }
    const [room] = await db
      .insert(channels)
      .values({ name, description: description || null, type: 'voice', createdBy: user.id })
      .returning();
    return NextResponse.json(room, { status: 201 });
  } catch (error) {
    console.error('Create voice room error:', error);
    return NextResponse.json({ error: 'Failed to create the room' }, { status: 500 });
  }
}

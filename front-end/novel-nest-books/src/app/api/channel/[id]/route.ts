import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { channels } from '@/db/schema';
import { getRequestUser } from '@/lib/auth-server';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!(await getRequestUser(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await params;
    const isUuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
    const room = isUuid && (await db.query.channels.findFirst({ where: and(eq(channels.id, id), eq(channels.type, 'voice')) }));
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    return NextResponse.json(room);
  } catch (error) {
    console.error('Fetch voice room error:', error);
    return NextResponse.json({ error: 'Failed to fetch the room' }, { status: 500 });
  }
}

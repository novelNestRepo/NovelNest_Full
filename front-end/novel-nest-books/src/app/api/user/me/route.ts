import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/auth-server';

export async function GET(request: Request) {
  try {
    const user = await getRequestUser(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json(user);
  } catch (error) {
    console.error('Fetch current user error:', error);
    return NextResponse.json({ error: 'Failed to fetch user profile' }, { status: 500 });
  }
}

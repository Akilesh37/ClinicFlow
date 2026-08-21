import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { releaseSlotHold } from '@/lib/slot-engine/concurrency';

// POST /api/slots/release
export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { slotId } = body;

    if (!slotId) {
      return NextResponse.json({ error: 'slotId is required.' }, { status: 400 });
    }

    await releaseSlotHold(slotId, session.userId);
    return NextResponse.json({ success: true, message: 'Slot hold released.' });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to release slot.' }, { status: 500 });
  }
}

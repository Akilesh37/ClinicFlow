import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { holdSlot, releaseSlotHold } from '@/lib/slot-engine/concurrency';

// POST /api/slots/hold
export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Please log in to reserve an appointment slot.' }, { status: 401 });
    }

    const body = await req.json();
    const { slotId } = body;

    if (!slotId) {
      return NextResponse.json({ error: 'slotId is required.' }, { status: 400 });
    }

    const result = await holdSlot(slotId, session.userId);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 409 });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      heldUntil: result.heldUntil,
      slot: result.slot,
    });
  } catch (error: any) {
    console.error('Hold Slot Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to hold slot.' }, { status: 500 });
  }
}

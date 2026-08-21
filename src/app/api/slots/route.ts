import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { cleanupExpiredSlotHolds } from '@/lib/slot-engine/concurrency';

export const dynamic = 'force-dynamic';

// GET /api/slots?doctorId=xxx&date=YYYY-MM-DD
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const doctorId = searchParams.get('doctorId'); // Can be User.id or DoctorProfile.id
    const date = searchParams.get('date');

    if (!doctorId || !date) {
      return NextResponse.json({ error: 'doctorId and date query parameters are required.' }, { status: 400 });
    }

    const session = await getSessionUser();
    const currentUserId = session?.userId;

    // Run quick housekeeping to free any expired holds
    await cleanupExpiredSlotHolds();

    // Resolve doctorProfile.id
    let resolvedDoctorProfileId = doctorId;
    const docProfile = await prisma.doctorProfile.findFirst({
      where: {
        OR: [{ id: doctorId }, { userId: doctorId }],
      },
    });

    if (docProfile) {
      resolvedDoctorProfileId = docProfile.id;
    }

    const slots = await prisma.slot.findMany({
      where: {
        doctorId: resolvedDoctorProfileId,
        date,
      },
      orderBy: {
        startTime: 'asc',
      },
    });

    const now = new Date();

    const formattedSlots = slots.map((s) => {
      let clientStatus = s.status;
      let isHeldByMe = false;
      let remainingHoldSeconds = 0;

      if (s.status === 'HELD') {
        if (s.heldUntil && s.heldUntil < now) {
          clientStatus = 'AVAILABLE';
        } else {
          isHeldByMe = s.heldByUserId === currentUserId;
          if (s.heldUntil) {
            remainingHoldSeconds = Math.max(0, Math.ceil((s.heldUntil.getTime() - now.getTime()) / 1000));
          }
        }
      }

      return {
        id: s.id,
        doctorId: s.doctorId,
        date: s.date,
        startTime: s.startTime,
        endTime: s.endTime,
        status: clientStatus,
        isHeldByMe,
        remainingHoldSeconds,
      };
    });

    return NextResponse.json({ slots: formattedSlots });
  } catch (error: any) {
    console.error('Slots GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch slots.' }, { status: 500 });
  }
}

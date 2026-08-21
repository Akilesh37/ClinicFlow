import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const HOLD_DURATION_MINUTES = 10;

async function holdSlotSimulated(slotId: string, userId: string) {
  const now = new Date();
  const heldUntil = new Date(now.getTime() + HOLD_DURATION_MINUTES * 60 * 1000);

  try {
    return await prisma.$transaction(async (tx) => {
      const slot = await tx.slot.findUnique({ where: { id: slotId } });
      if (!slot) return { success: false, status: 404, message: 'Slot not found' };
      if (slot.status === 'BOOKED' || slot.status === 'BLOCKED') {
        return { success: false, status: 409, message: 'Slot unavailable' };
      }

      if (slot.status === 'HELD' && slot.heldByUserId !== userId) {
        if (slot.heldUntil && slot.heldUntil > now) {
          return { success: false, status: 409, message: 'Slot already held by competing patient' };
        }
      }

      const updated = await tx.slot.update({
        where: { id: slotId },
        data: {
          status: 'HELD',
          heldByUserId: userId,
          heldUntil: heldUntil,
          version: { increment: 1 },
        },
      });

      return { success: true, status: 200, slot: updated };
    });
  } catch (err: any) {
    return { success: false, status: 409, message: err.message || 'Transaction conflict' };
  }
}

// POST /api/admin/stress-test - Fires 10 concurrent requests at 1 slot
export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin role required.' }, { status: 403 });
    }

    const testSlot = await prisma.slot.findFirst({
      where: { status: 'AVAILABLE' },
      include: { doctor: { include: { user: true } } },
    });

    if (!testSlot) {
      return NextResponse.json({ error: 'No available slot found to run concurrency stress test.' }, { status: 404 });
    }

    const simulatedPatients = [
      'patient-1', 'patient-2', 'patient-3', 'patient-4', 'patient-5',
      'patient-6', 'patient-7', 'patient-8', 'patient-9', 'patient-10',
    ];

    const startTime = Date.now();

    // Fire 10 simultaneous asynchronous requests concurrently
    const promises = simulatedPatients.map((patientId, idx) => {
      return holdSlotSimulated(testSlot.id, patientId).then((res) => ({
        patientIndex: idx + 1,
        patientId,
        status: res.status,
        success: res.success,
        message: res.message || '10-Minute Hold Lease Granted',
      }));
    });

    const results = await Promise.all(promises);
    const elapsedMs = Date.now() - startTime;

    const successCount = results.filter((r) => r.success).length;
    const conflictCount = results.filter((r) => !r.success).length;

    // Release test slot back
    await prisma.slot.update({
      where: { id: testSlot.id },
      data: { status: 'AVAILABLE', heldByUserId: null, heldUntil: null },
    });

    return NextResponse.json({
      slot: {
        id: testSlot.id,
        date: testSlot.date,
        time: testSlot.startTime,
        doctorName: testSlot.doctor?.user?.name,
      },
      elapsedMs,
      successCount,
      conflictCount,
      requests: results,
    });
  } catch (error: any) {
    console.error('Stress Test Error:', error);
    return NextResponse.json({ error: 'Failed to run concurrency stress test.' }, { status: 500 });
  }
}

import { prisma } from '@/lib/prisma';

export const HOLD_DURATION_MINUTES = 10;

export interface SlotHoldResult {
  success: boolean;
  message: string;
  heldUntil?: Date;
  slot?: any;
}

/**
 * Ephemeral Slot Hold Mechanism (10-Minute Lease)
 * Prevents race conditions and double-booking attempts safely.
 */
export async function holdSlot(slotId: string, userId: string): Promise<SlotHoldResult> {
  const now = new Date();
  const heldUntil = new Date(now.getTime() + HOLD_DURATION_MINUTES * 60 * 1000);

  return prisma.$transaction(async (tx) => {
    const slot = await tx.slot.findUnique({
      where: { id: slotId },
      include: {
        doctor: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!slot) {
      return { success: false, message: 'Selected appointment slot was not found.' };
    }

    if (slot.status === 'BOOKED') {
      return { success: false, message: 'This slot has already been confirmed and booked by another patient.' };
    }

    if (slot.status === 'BLOCKED') {
      return { success: false, message: 'This slot is blocked due to doctor leave or clinic schedule changes.' };
    }

    // Check if currently held by someone else with active lease
    if (slot.status === 'HELD' && slot.heldByUserId !== userId) {
      if (slot.heldUntil && slot.heldUntil > now) {
        const remainingSeconds = Math.ceil((slot.heldUntil.getTime() - now.getTime()) / 1000);
        return {
          success: false,
          message: `Slot is temporarily reserved by another patient (${remainingSeconds}s remaining on hold). Please select another slot.`,
        };
      }
    }

    // Release any other slot currently held by this user
    await tx.slot.updateMany({
      where: {
        heldByUserId: userId,
        status: 'HELD',
        id: { not: slotId },
      },
      data: {
        status: 'AVAILABLE',
        heldByUserId: null,
        heldUntil: null,
      },
    });

    // Acquire atomic lease
    const updatedSlot = await tx.slot.update({
      where: { id: slotId },
      data: {
        status: 'HELD',
        heldByUserId: userId,
        heldUntil: heldUntil,
        version: { increment: 1 },
      },
      include: {
        doctor: {
          include: {
            user: true,
          },
        },
      },
    });

    return {
      success: true,
      message: `Slot held successfully for ${HOLD_DURATION_MINUTES} minutes.`,
      heldUntil,
      slot: updatedSlot,
    };
  });
}

/**
 * Release Slot Hold
 */
export async function releaseSlotHold(slotId: string, userId: string): Promise<boolean> {
  try {
    await prisma.slot.updateMany({
      where: {
        id: slotId,
        heldByUserId: userId,
        status: 'HELD',
      },
      data: {
        status: 'AVAILABLE',
        heldByUserId: null,
        heldUntil: null,
      },
    });
    return true;
  } catch (error) {
    console.error('Error releasing slot hold:', error);
    return false;
  }
}

/**
 * Housekeeping: Free all expired slot holds across the system
 */
export async function cleanupExpiredSlotHolds(): Promise<number> {
  const now = new Date();
  const result = await prisma.slot.updateMany({
    where: {
      status: 'HELD',
      heldUntil: {
        lt: now,
      },
    },
    data: {
      status: 'AVAILABLE',
      heldByUserId: null,
      heldUntil: null,
    },
  });

  return result.count;
}

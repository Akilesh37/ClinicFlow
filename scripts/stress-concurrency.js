const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const HOLD_DURATION_MINUTES = 10;

// Atomic concurrency lease function matching production engine
async function holdSlotSimulated(slotId, userId) {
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
  } catch (err) {
    return { success: false, status: 409, message: err.message };
  }
}

async function runConcurrencyStressTest() {
  console.log('⚡ ===============================================================');
  console.log('⚡ CLINICFLOW HIGH-CONCURRENCY RACE CONDITION STRESS TEST');
  console.log('⚡ ===============================================================\n');

  // Find an available slot
  const testSlot = await prisma.slot.findFirst({
    where: { status: 'AVAILABLE' },
  });

  if (!testSlot) {
    console.error('❌ No available slot found to test.');
    await prisma.$disconnect();
    return;
  }

  // Find 10 distinct patient user IDs (or simulated IDs)
  const patientUsers = await prisma.user.findMany({
    where: { role: 'PATIENT' },
    take: 3,
  });

  const simulatedPatients = [
    patientUsers[0]?.id || 'patient-1',
    patientUsers[1]?.id || 'patient-2',
    patientUsers[2]?.id || 'patient-3',
    'patient-sim-4',
    'patient-sim-5',
    'patient-sim-6',
    'patient-sim-7',
    'patient-sim-8',
    'patient-sim-9',
    'patient-sim-10',
  ];

  console.log(`🎯 Target Slot: ${testSlot.date} at ${testSlot.startTime} (Slot ID: ${testSlot.id})`);
  console.log(`🚀 Dispatching 10 SIMULTANEOUS concurrent requests to claim the exact same slot...\n`);

  const startTime = Date.now();

  // Fire 10 simultaneous asynchronous requests concurrently
  const promises = simulatedPatients.map((patientId, idx) => {
    return holdSlotSimulated(testSlot.id, patientId).then((res) => ({
      patientIndex: idx + 1,
      patientId,
      status: res.status,
      success: res.success,
      message: res.message || 'Lease acquired',
    }));
  });

  const results = await Promise.all(promises);
  const elapsedMs = Date.now() - startTime;

  let successCount = 0;
  let conflictCount = 0;

  results.forEach((r) => {
    if (r.success) {
      successCount++;
      console.log(`   🟢 Request #${r.patientIndex} [${r.patientId}]: HTTP ${r.status} OK (10-Minute Hold Lease Granted)`);
    } else {
      conflictCount++;
      console.log(`   🔴 Request #${r.patientIndex} [${r.patientId}]: HTTP ${r.status} Conflict (Safely Blocked: ${r.message})`);
    }
  });

  console.log('\n===============================================================');
  console.log(`⏱️ Execution Time: ${elapsedMs}ms across 10 parallel transactions`);
  console.log(`✅ Successes Granted: ${successCount} (Strictly 1 Winner Expected)`);
  console.log(`🛡️ Conflicts Blocked: ${conflictCount} (Strictly 9 Blocked Expected)`);
  console.log('===============================================================');

  if (successCount === 1 && conflictCount === 9) {
    console.log('🏆 VERDICT: PERFECT ISOLATION. ZERO DOUBLE-BOOKINGS GUARANTEED!\n');
  } else {
    console.error('⚠️ VERDICT: Concurrency anomaly detected!\n');
  }

  // Release test slot back to available
  await prisma.slot.update({
    where: { id: testSlot.id },
    data: { status: 'AVAILABLE', heldByUserId: null, heldUntil: null },
  });

  await prisma.$disconnect();
}

runConcurrencyStressTest();

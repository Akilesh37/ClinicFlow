import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/admin/metrics
export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin role required.' }, { status: 403 });
    }

    const [
      totalPatients,
      totalDoctors,
      totalAppointments,
      appointmentsByStatus,
      urgencyDistribution,
      activeSlotHolds,
      notificationLogs,
      recentLeaves,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'PATIENT' } }),
      prisma.user.count({ where: { role: 'DOCTOR' } }),
      prisma.appointment.count(),
      prisma.appointment.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      prisma.preVisitSummary.groupBy({
        by: ['urgencyLevel'],
        _count: { urgencyLevel: true },
      }),
      prisma.slot.findMany({
        where: {
          status: 'HELD',
          heldUntil: { gte: new Date() },
        },
        include: {
          heldByUser: true,
          doctor: { include: { user: true } },
        },
      }),
      prisma.notificationLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.doctorLeave.findMany({
        include: {
          doctor: { include: { user: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    const statusCounts = appointmentsByStatus.reduce((acc: any, cur) => {
      acc[cur.status] = cur._count.status;
      return acc;
    }, {});

    const urgencyCounts = urgencyDistribution.reduce((acc: any, cur) => {
      acc[cur.urgencyLevel] = cur._count.urgencyLevel;
      return acc;
    }, {});

    const dlqCount = await prisma.notificationLog.count({
      where: { status: 'DLQ' },
    });

    return NextResponse.json({
      metrics: {
        totalPatients,
        totalDoctors,
        totalAppointments,
        statusCounts,
        urgencyCounts,
        activeSlotHoldsCount: activeSlotHolds.length,
        dlqCount,
      },
      activeSlotHolds,
      recentNotifications: notificationLogs,
      recentLeaves,
    });
  } catch (error: any) {
    console.error('Admin Metrics Error:', error);
    return NextResponse.json({ error: 'Failed to fetch admin metrics.' }, { status: 500 });
  }
}

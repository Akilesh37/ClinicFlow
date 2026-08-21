import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/medication/log?date=YYYY-MM-DD
export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

    const whereClause: any = { date };
    if (session.role === 'PATIENT') {
      whereClause.patientId = session.userId;
    }

    const logs = await prisma.medicationDoseLog.findMany({
      where: whereClause,
      include: {
        appointment: {
          include: {
            doctor: {
              include: { doctorProfile: true },
            },
          },
        },
      },
      orderBy: { scheduledTime: 'asc' },
    });

    return NextResponse.json({ logs });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch medication logs.' }, { status: 500 });
  }
}

// POST /api/medication/log - Update dose status (TAKEN / SKIPPED / PENDING)
export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { logId, status } = body;

    if (!logId || !status) {
      return NextResponse.json({ error: 'logId and status are required.' }, { status: 400 });
    }

    const log = await prisma.medicationDoseLog.findUnique({
      where: { id: logId },
    });

    if (!log) {
      return NextResponse.json({ error: 'Dose log not found.' }, { status: 404 });
    }

    if (session.role === 'PATIENT' && log.patientId !== session.userId) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const updated = await prisma.medicationDoseLog.update({
      where: { id: logId },
      data: {
        status,
        takenAt: status === 'TAKEN' ? new Date() : null,
      },
    });

    return NextResponse.json({
      message: `Medication marked as ${status}.`,
      log: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to update dose status.' }, { status: 500 });
  }
}

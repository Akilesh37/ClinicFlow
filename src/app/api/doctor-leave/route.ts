import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { applyDoctorLeave } from '@/lib/leave-engine/conflict-resolver';

export const dynamic = 'force-dynamic';

// GET /api/doctor-leave
export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const doctorIdParam = searchParams.get('doctorId');

    let whereClause: any = {};

    if (session.role === 'DOCTOR') {
      const doc = await prisma.doctorProfile.findUnique({ where: { userId: session.userId } });
      if (doc) whereClause.doctorId = doc.id;
    } else if (doctorIdParam) {
      whereClause.doctorId = doctorIdParam;
    }

    const leaves = await prisma.doctorLeave.findMany({
      where: whereClause,
      include: {
        doctor: {
          include: { user: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ leaves });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch doctor leaves.' }, { status: 500 });
  }
}

// POST /api/doctor-leave - Apply for leave & trigger conflict resolution
export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== 'DOCTOR' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Doctor or Admin role required.' }, { status: 403 });
    }

    const body = await req.json();
    let { doctorId, startDate, endDate, reason } = body;

    if (!startDate || !endDate || !reason) {
      return NextResponse.json({ error: 'startDate, endDate, and reason are required.' }, { status: 400 });
    }

    // If submitted by Doctor, automatically set doctorId
    if (session.role === 'DOCTOR') {
      const doc = await prisma.doctorProfile.findUnique({ where: { userId: session.userId } });
      if (!doc) {
        return NextResponse.json({ error: 'Doctor profile not found.' }, { status: 404 });
      }
      doctorId = doc.id;
    }

    if (!doctorId) {
      return NextResponse.json({ error: 'doctorId is required.' }, { status: 400 });
    }

    // Resolve doctorProfile.id if User.id was passed
    const docProfile = await prisma.doctorProfile.findFirst({
      where: { OR: [{ id: doctorId }, { userId: doctorId }] },
    });

    if (!docProfile) {
      return NextResponse.json({ error: 'Doctor profile not found.' }, { status: 404 });
    }

    // Execute Leave Conflict Resolution Engine
    const result = await applyDoctorLeave({
      doctorId: docProfile.id,
      startDate,
      endDate,
      reason,
    });

    return NextResponse.json({
      message: `Leave approved. ${result.affectedAppointmentsCount} appointment(s) automatically transitioned and patients notified.`,
      result,
    }, { status: 201 });
  } catch (error: any) {
    console.error('Doctor Leave Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to submit leave.' }, { status: 500 });
  }
}

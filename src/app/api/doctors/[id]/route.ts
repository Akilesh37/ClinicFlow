import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

// GET /api/doctors/[id]
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const doctorUser = await prisma.user.findFirst({
      where: {
        id: params.id,
        role: 'DOCTOR',
      },
      include: {
        doctorProfile: {
          include: {
            leaves: {
              orderBy: { startDate: 'desc' },
            },
          },
        },
      },
    });

    if (!doctorUser || !doctorUser.doctorProfile) {
      return NextResponse.json({ error: 'Doctor not found.' }, { status: 404 });
    }

    return NextResponse.json({
      doctor: {
        id: doctorUser.id,
        name: doctorUser.name,
        email: doctorUser.email,
        phone: doctorUser.phone,
        doctorProfile: doctorUser.doctorProfile,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch doctor.' }, { status: 500 });
  }
}

// PUT /api/doctors/[id] - Update doctor profile
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== 'ADMIN' && session.userId !== params.id)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      specialization,
      experienceYears,
      consultationFee,
      slotDurationMinutes,
      workingDays,
      startTime,
      endTime,
      bio,
      isAvailable,
    } = body;

    const doctorUser = await prisma.user.findUnique({
      where: { id: params.id },
      include: { doctorProfile: true },
    });

    if (!doctorUser || !doctorUser.doctorProfile) {
      return NextResponse.json({ error: 'Doctor not found.' }, { status: 404 });
    }

    // Update user info
    if (name) {
      await prisma.user.update({
        where: { id: params.id },
        data: { name },
      });
    }

    // Update doctor profile
    const updatedProfile = await prisma.doctorProfile.update({
      where: { id: doctorUser.doctorProfile.id },
      data: {
        ...(specialization ? { specialization } : {}),
        ...(experienceYears !== undefined ? { experienceYears: Number(experienceYears) } : {}),
        ...(consultationFee !== undefined ? { consultationFee: parseFloat(consultationFee) } : {}),
        ...(slotDurationMinutes !== undefined ? { slotDurationMinutes: Number(slotDurationMinutes) } : {}),
        ...(workingDays ? { workingDays } : {}),
        ...(startTime ? { startTime } : {}),
        ...(endTime ? { endTime } : {}),
        ...(bio !== undefined ? { bio } : {}),
        ...(isAvailable !== undefined ? { isAvailable: Boolean(isAvailable) } : {}),
      },
    });

    return NextResponse.json({
      message: 'Doctor profile updated successfully.',
      doctorProfile: updatedProfile,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update doctor.' }, { status: 500 });
  }
}

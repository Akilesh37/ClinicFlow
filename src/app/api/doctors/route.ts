import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/doctors - Search & filter doctors
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const specialization = searchParams.get('specialization') || '';
    const maxFee = searchParams.get('maxFee') ? parseFloat(searchParams.get('maxFee')!) : undefined;

    const whereClause: any = {
      role: 'DOCTOR',
      doctorProfile: {
        isAvailable: true,
      },
    };

    if (specialization) {
      whereClause.doctorProfile.specialization = {
        contains: specialization,
      };
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { doctorProfile: { specialization: { contains: search } } },
        { doctorProfile: { bio: { contains: search } } },
      ];
    }

    if (maxFee) {
      whereClause.doctorProfile.consultationFee = {
        lte: maxFee,
      };
    }

    const doctors = await prisma.user.findMany({
      where: whereClause,
      include: {
        doctorProfile: {
          include: {
            leaves: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    const sanitized = doctors.map((doc) => ({
      id: doc.id,
      name: doc.name,
      email: doc.email,
      phone: doc.phone,
      doctorProfile: doc.doctorProfile,
    }));

    return NextResponse.json({ doctors: sanitized });
  } catch (error: any) {
    console.error('Doctors GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch doctors list.' }, { status: 500 });
  }
}

// Helper: generate slots for a doctor for the next 14 days
function generateDoctorSlots(startTime: string, endTime: string, durationMinutes: number) {
  const slots: { start: string; end: string }[] = [];
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);

  let currentMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  while (currentMinutes + durationMinutes <= endMinutes) {
    const sH = Math.floor(currentMinutes / 60).toString().padStart(2, '0');
    const sM = (currentMinutes % 60).toString().padStart(2, '0');
    const eH = Math.floor((currentMinutes + durationMinutes) / 60).toString().padStart(2, '0');
    const eM = ((currentMinutes + durationMinutes) % 60).toString().padStart(2, '0');

    slots.push({
      start: `${sH}:${sM}`,
      end: `${eH}:${eM}`,
    });

    currentMinutes += durationMinutes;
  }

  return slots;
}

// POST /api/doctors - Admin creates doctor profile
export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin role required.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      email,
      password = 'password123',
      phone,
      specialization,
      experienceYears = 5,
      consultationFee = 80.0,
      slotDurationMinutes = 30,
      workingDays = 'MON,TUE,WED,THU,FRI',
      startTime = '09:00',
      endTime = '17:00',
      bio,
    } = body;

    if (!name || !email || !specialization) {
      return NextResponse.json({ error: 'Name, email, and specialization are required.' }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        name,
        phone,
        role: 'DOCTOR',
        doctorProfile: {
          create: {
            specialization,
            experienceYears: Number(experienceYears),
            consultationFee: parseFloat(consultationFee),
            slotDurationMinutes: Number(slotDurationMinutes),
            workingDays,
            startTime,
            endTime,
            bio,
            isAvailable: true,
          },
        },
      },
      include: {
        doctorProfile: true,
      },
    });

    // Auto-generate upcoming 14 days of slots
    const generatedTimeSlots = generateDoctorSlots(startTime, endTime, Number(slotDurationMinutes));
    const today = new Date();

    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];

      for (const t of generatedTimeSlots) {
        try {
          await prisma.slot.create({
            data: {
              doctorId: user.doctorProfile!.id,
              date: dateStr,
              startTime: t.start,
              endTime: t.end,
              status: 'AVAILABLE',
            },
          });
        } catch (e) {
          // ignore duplicate if already exists
        }
      }
    }

    return NextResponse.json({
      message: 'Doctor profile and slots created successfully.',
      doctor: {
        id: user.id,
        name: user.name,
        email: user.email,
        doctorProfile: user.doctorProfile,
      },
    }, { status: 201 });
  } catch (error: any) {
    console.error('Doctor POST Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to create doctor profile.' }, { status: 500 });
  }
}

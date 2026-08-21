import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, comparePassword, signToken, setAuthCookie, clearAuthCookie, getSessionUser } from '@/lib/auth';

// POST /api/auth/register
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, name, phone, role = 'PATIENT', dateOfBirth, gender, bloodGroup, allergies, chronicConditions } = body;

    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Name, email, and password are required.' }, { status: 400 });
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
        role: role.toUpperCase(),
        ...(role.toUpperCase() === 'PATIENT'
          ? {
              patientProfile: {
                create: {
                  dateOfBirth,
                  gender,
                  bloodGroup,
                  allergies,
                  chronicConditions,
                },
              },
            }
          : {}),
      },
      include: {
        patientProfile: true,
        doctorProfile: true,
      },
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as 'PATIENT' | 'DOCTOR' | 'ADMIN',
    });

    setAuthCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        patientProfile: user.patientProfile,
        doctorProfile: user.doctorProfile,
      },
    }, { status: 201 });
  } catch (error: any) {
    console.error('Register API Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to register user.' }, { status: 500 });
  }
}

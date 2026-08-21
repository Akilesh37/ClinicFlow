import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { execSync } from 'child_process';
import path from 'path';

export const dynamic = 'force-dynamic';

// POST /api/admin/reset - 1-Click Database Reset & Reseed
export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin role required.' }, { status: 403 });
    }

    const rootDir = process.cwd();
    execSync('node prisma/seed.js', { cwd: rootDir, stdio: 'pipe' });

    return NextResponse.json({
      success: true,
      message: 'Database reset and reseeded with clean demo data successfully.',
    });
  } catch (error: any) {
    console.error('Reset DB Error:', error);
    return NextResponse.json({ error: 'Failed to reset database.' }, { status: 500 });
  }
}

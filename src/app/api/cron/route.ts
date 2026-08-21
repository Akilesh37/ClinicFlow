import { NextRequest, NextResponse } from 'next/server';
import { runBackgroundWorker } from '@/lib/queue/background-worker';
import { getSessionUser } from '@/lib/auth';

const CRON_SECRET = process.env.CRON_SECRET;

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}

async function handleCron(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const { searchParams } = new URL(req.url);
    const querySecret = searchParams.get('secret');

    let isAuthorized = false;

    // Check CRON_SECRET bearer token or query secret (fail-closed if CRON_SECRET not configured)
    if (CRON_SECRET) {
      if (authHeader === `Bearer ${CRON_SECRET}` || querySecret === CRON_SECRET) {
        isAuthorized = true;
      }
    }

    // Allow logged-in ADMIN users to trigger cron for testing/telemetry
    if (!isAuthorized) {
      const session = await getSessionUser();
      if (session && session.role === 'ADMIN') {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid or missing CRON_SECRET.' },
        { status: 401 }
      );
    }

    // Execute background queue worker
    const report = await runBackgroundWorker();

    return NextResponse.json({
      success: true,
      message: 'Background worker executed successfully.',
      report,
    });
  } catch (error: any) {
    console.error('Cron Execution Error:', error);
    return NextResponse.json({ error: error.message || 'Cron job failed.' }, { status: 500 });
  }
}

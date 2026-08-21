import { NextRequest, NextResponse } from 'next/server';
import { generatePreVisitSummary } from '@/lib/llm/gemini';

// POST /api/llm/triage - Real-time symptom triage analysis
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { chiefComplaint, duration, painScale, symptomsList, allergies, currentMedications } = body;

    if (!chiefComplaint) {
      return NextResponse.json({ error: 'chiefComplaint is required for triage analysis.' }, { status: 400 });
    }

    const triage = await generatePreVisitSummary({
      chiefComplaint,
      duration: duration || 'Not specified',
      painScale: Number(painScale || 0),
      symptomsList: symptomsList || chiefComplaint,
      allergies,
      currentMedications,
    });

    return NextResponse.json({ triage });
  } catch (error: any) {
    console.error('Triage Endpoint Error:', error);
    return NextResponse.json({ error: 'Failed to analyze symptoms.' }, { status: 500 });
  }
}

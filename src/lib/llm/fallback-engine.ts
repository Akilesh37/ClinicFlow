export interface PreVisitAnalysisResult {
  urgencyLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'EMERGENCY';
  chiefComplaintSummary: string;
  triageRationale: string;
  suggestedDoctorQuestions: string[];
  redFlags: string[];
  generatedBy: 'AI' | 'FALLBACK';
}

export interface PostVisitAnalysisResult {
  patientFriendlySummary: string;
  simplifiedPrescription: Array<{
    medicine: string;
    when: string;
    how: string;
    purpose: string;
  }>;
  keyPrecautions: string[];
  whenToSeekEmergency: string[];
  followUpInstructions: string;
  generatedBy: 'AI' | 'FALLBACK';
}

/**
 * Deterministic Clinical Fallback NLP Parser
 * Executes when LLM API keys are absent, quota exceeded, or network latency exceeds timeout.
 */
export function generateFallbackPreVisitSummary(input: {
  chiefComplaint: string;
  duration: string;
  painScale: number;
  symptomsList: string;
  allergies?: string | null;
  currentMedications?: string | null;
}): PreVisitAnalysisResult {
  const text = `${input.chiefComplaint} ${input.symptomsList}`.toLowerCase();
  const pain = input.painScale || 0;

  // Red-flag detection matrix
  const emergencyKeywords = ['chest pain', 'substernal', 'radiating to arm', 'difficulty breathing', 'shortness of breath', 'loss of consciousness', 'syncope', 'facial droop', 'speech slurred', 'anaphylaxis'];
  const highUrgencyKeywords = ['severe pain', 'blood', 'bleeding', 'high fever', 'vomiting blood', 'unbearable', 'dizziness', 'palpitations', 'tachycardia', 'vision loss'];
  const mediumUrgencyKeywords = ['rash', 'swelling', 'fever', 'cough', 'migraine', 'vomiting', 'diarrhea', 'infection', 'persistent', 'joint pain'];

  let urgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'EMERGENCY' = 'LOW';
  const redFlags: string[] = [];

  for (const kw of emergencyKeywords) {
    if (text.includes(kw)) {
      urgency = 'EMERGENCY';
      redFlags.push(`Critical symptom detected: ${kw}`);
    }
  }

  if (urgency !== 'EMERGENCY') {
    if (pain >= 8) {
      urgency = 'HIGH';
      redFlags.push(`Severe pain intensity rated ${pain}/10`);
    } else {
      for (const kw of highUrgencyKeywords) {
        if (text.includes(kw)) {
          urgency = 'HIGH';
          redFlags.push(`Elevated symptom detected: ${kw}`);
          break;
        }
      }
    }
  }

  if (urgency === 'LOW') {
    if (pain >= 5) {
      urgency = 'MEDIUM';
    } else {
      for (const kw of mediumUrgencyKeywords) {
        if (text.includes(kw)) {
          urgency = 'MEDIUM';
          break;
        }
      }
    }
  }

  // Generate 3 targeted doctor exploration questions
  const questions: string[] = [
    `Can you describe the onset and whether symptoms are constant or episodic over the ${input.duration || 'recent period'}?`,
    `Are there specific triggers or aggravating factors that worsen the discomfort (e.g. physical activity, food, posture)?`,
    `Have any previous medications or treatments provided measurable relief?`,
  ];

  if (urgency === 'HIGH' || urgency === 'EMERGENCY') {
    questions[0] = `What is the exact progression of the severity, and have you experienced any sweating, shortness of breath, or dizziness?`;
  }

  if (input.allergies && input.allergies.trim() && input.allergies.toLowerCase() !== 'none') {
    questions[2] = `Confirm patient allergies to ${input.allergies} before prescribing treatment.`;
  }

  const rationale =
    urgency === 'EMERGENCY'
      ? 'Emergency triage: Potential acute cardiovascular, respiratory, or neurological warning signs requiring urgent clinical assessment.'
      : urgency === 'HIGH'
      ? `High triage: Elevated pain score (${pain}/10) or acute symptoms requiring priority same-day consultation.`
      : urgency === 'MEDIUM'
      ? 'Medium triage: Moderate symptomatic presentation with notable localized discomfort requiring standard clinical evaluation.'
      : 'Low triage: Stable, non-acute symptoms suitable for routine outpatient review.';

  return {
    urgencyLevel: urgency,
    chiefComplaintSummary: `${input.chiefComplaint}. Duration: ${input.duration}. Pain score: ${pain}/10.`,
    triageRationale: rationale,
    suggestedDoctorQuestions: questions,
    redFlags: redFlags.length > 0 ? redFlags : ['No immediate critical red flags detected on initial intake.'],
    generatedBy: 'FALLBACK',
  };
}

export function generateFallbackPostVisitSummary(input: {
  clinicalDiagnosis: string;
  examinationNotes: string;
  prescriptionItems?: Array<{
    medicineName: string;
    dosage: string;
    frequency: string;
    timing: string;
    durationDays: number | string;
    instructions?: string;
  }>;
  followUpDate?: string | null;
  followUpInstructions?: string | null;
}): PostVisitAnalysisResult {
  const simplifiedPrescriptions = (input.prescriptionItems || []).map((item) => {
    let when = item.frequency;
    if (item.frequency === '1-0-1') when = 'Twice a day (Morning & Night)';
    else if (item.frequency === '1-1-1') when = 'Three times a day (Morning, Afternoon & Night)';
    else if (item.frequency === '1-0-0') when = 'Once a day in the Morning';
    else if (item.frequency === '0-0-1') when = 'Once a day before Bedtime';

    return {
      medicine: `${item.medicineName} (${item.dosage})`,
      when: `${when}${item.timing ? ` - ${item.timing}` : ''}`,
      how: item.instructions || `Take as prescribed for ${item.durationDays} days. Do not skip doses.`,
      purpose: `Prescribed by doctor for ${input.clinicalDiagnosis || 'your condition'}.`,
    };
  });

  return {
    patientFriendlySummary: `During your visit, the doctor diagnosed you with ${input.clinicalDiagnosis || 'your reported condition'}. With the recommended treatment plan and rest, your symptoms should steadily improve over the coming days.`,
    simplifiedPrescription: simplifiedPrescriptions.length > 0 ? simplifiedPrescriptions : [
      {
        medicine: 'Standard Care & Hydration',
        when: 'Throughout the day',
        how: 'Drink plenty of water and get sufficient rest.',
        purpose: 'Supports the body natural recovery.'
      }
    ],
    keyPrecautions: [
      'Take your medications at regular, consistent times with plenty of water.',
      'Maintain adequate hydration and rest to support your immune system.',
      'Avoid strenuous physical exertion until cleared by your doctor.'
    ],
    whenToSeekEmergency: [
      'Sudden onset of severe shortness of breath or chest pain.',
      'Uncontrolled high fever exceeding 102°F that does not respond to medication.',
      'Signs of severe allergic reaction like facial swelling or hives.'
    ],
    followUpInstructions: input.followUpDate
      ? `Please return for your follow-up appointment on ${input.followUpDate}. ${input.followUpInstructions || ''}`
      : input.followUpInstructions || 'Contact the clinic if symptoms do not improve within 5 to 7 days.',
    generatedBy: 'FALLBACK',
  };
}

import { GoogleGenerativeAI } from '@google/generative-ai';
import { PRE_VISIT_SYSTEM_PROMPT, POST_VISIT_SYSTEM_PROMPT } from './prompt-templates';
import {
  generateFallbackPreVisitSummary,
  generateFallbackPostVisitSummary,
  PreVisitAnalysisResult,
  PostVisitAnalysisResult,
} from './fallback-engine';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// Timeout wrapper
function withTimeout<T>(promise: Promise<T>, timeoutMs = 8000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`LLM call timed out after ${timeoutMs}ms`)), timeoutMs)
    ),
  ]);
}

/**
 * Generate Pre-Visit Triage Summary
 */
export async function generatePreVisitSummary(input: {
  chiefComplaint: string;
  duration: string;
  painScale: number;
  symptomsList: string;
  allergies?: string | null;
  currentMedications?: string | null;
}): Promise<PreVisitAnalysisResult> {
  if (!genAI || !apiKey) {
    console.warn('[LLM] GEMINI_API_KEY not configured. Using deterministic clinical fallback engine.');
    return generateFallbackPreVisitSummary(input);
  }

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
      systemInstruction: PRE_VISIT_SYSTEM_PROMPT,
    });

    const prompt = `
Analyse these symptoms and return: urgency level (Low / Medium / High), chief complaint, and three suggested questions for the doctor. Symptoms:
- Chief Complaint: ${input.chiefComplaint}
- Duration: ${input.duration}
- Pain Severity Score (0-10): ${input.painScale}
- Accompanying Symptoms: ${input.symptomsList}
- Known Allergies: ${input.allergies || 'None'}
- Current Active Medications: ${input.currentMedications || 'None'}
`;

    const result = await withTimeout(model.generateContent(prompt), 9000);
    const responseText = result.response.text();
    const parsed = JSON.parse(responseText);

    const validUrgency = ['LOW', 'MEDIUM', 'HIGH', 'EMERGENCY'].includes(parsed.urgencyLevel?.toUpperCase())
      ? (parsed.urgencyLevel.toUpperCase() as PreVisitAnalysisResult['urgencyLevel'])
      : 'MEDIUM';

    return {
      urgencyLevel: validUrgency,
      chiefComplaintSummary: parsed.chiefComplaintSummary || input.chiefComplaint,
      triageRationale: parsed.triageRationale || 'Generated via AI clinical triage model.',
      suggestedDoctorQuestions: Array.isArray(parsed.suggestedDoctorQuestions)
        ? parsed.suggestedDoctorQuestions.slice(0, 3)
        : ['What is the exact onset of symptoms?', 'Are there any aggravating factors?', 'Any prior medication response?'],
      redFlags: Array.isArray(parsed.redFlags) ? parsed.redFlags : [],
      generatedBy: 'AI',
    };
  } catch (error) {
    console.error('[LLM Error in PreVisitSummary] Gracefully degrading to fallback parser:', error);
    return generateFallbackPreVisitSummary(input);
  }
}

/**
 * Generate Patient-Friendly Post-Visit Summary & Care Plan
 */
export async function generatePostVisitSummary(input: {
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
}): Promise<PostVisitAnalysisResult> {
  if (!genAI || !apiKey) {
    console.warn('[LLM] GEMINI_API_KEY not configured. Using deterministic post-visit fallback engine.');
    return generateFallbackPostVisitSummary(input);
  }

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.3,
      },
      systemInstruction: POST_VISIT_SYSTEM_PROMPT,
    });

    const prompt = `
Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps.

Clinical Consultation Details:
- Doctor Clinical Diagnosis: ${input.clinicalDiagnosis}
- Examination & Vitals Notes: ${input.examinationNotes}
- Prescribed Medications: ${JSON.stringify(input.prescriptionItems || [], null, 2)}
- Follow-up Plan: ${input.followUpDate ? `Return on ${input.followUpDate}` : 'None specified'}
- Doctor Follow-up Instructions: ${input.followUpInstructions || 'Standard monitoring'}
`;

    const result = await withTimeout(model.generateContent(prompt), 9000);
    const responseText = result.response.text();
    const parsed = JSON.parse(responseText);

    return {
      patientFriendlySummary: parsed.patientFriendlySummary || `Your doctor diagnosed you with ${input.clinicalDiagnosis}. Follow your prescription and get plenty of rest.`,
      simplifiedPrescription: Array.isArray(parsed.simplifiedPrescription) ? parsed.simplifiedPrescription : [],
      keyPrecautions: Array.isArray(parsed.keyPrecautions) ? parsed.keyPrecautions : ['Stay hydrated and take medicines as scheduled.'],
      whenToSeekEmergency: Array.isArray(parsed.whenToSeekEmergency) ? parsed.whenToSeekEmergency : ['Seek immediate care if severe breathing difficulty or intense pain develops.'],
      followUpInstructions: parsed.followUpInstructions || input.followUpInstructions || 'Contact clinic if symptoms persist.',
      generatedBy: 'AI',
    };
  } catch (error) {
    console.error('[LLM Error in PostVisitSummary] Gracefully degrading to fallback parser:', error);
    return generateFallbackPostVisitSummary(input);
  }
}

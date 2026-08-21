'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  FileText,
  Pill,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Plus,
  Trash2,
  ArrowLeft,
  Calendar,
  HeartPulse,
  Stethoscope,
  Activity,
  AlertTriangle,
} from 'lucide-react';
import { UrgencyBadge } from '@/components/shared/UrgencyBadge';
import confetti from 'canvas-confetti';

export default function DoctorConsultationRoomPage() {
  const router = useRouter();
  const params = useParams();
  const appointmentId = params.id as string;

  const [appointment, setAppointment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Clinical Examination Inputs
  const [vitals, setVitals] = useState({
    bp: '120/80',
    pulse: '72',
    temp: '98.6',
    weight: '70kg',
    spO2: '99%',
  });
  const [clinicalDiagnosis, setClinicalDiagnosis] = useState('');
  const [examinationNotes, setExaminationNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpInstructions, setFollowUpInstructions] = useState('');

  // Digital Prescription Items
  const [prescriptionItems, setPrescriptionItems] = useState<
    Array<{
      medicineName: string;
      dosage: string;
      frequency: string;
      timing: string;
      durationDays: number;
      instructions: string;
    }>
  >([
    {
      medicineName: '',
      dosage: '',
      frequency: '1-0-1',
      timing: 'After meals',
      durationDays: 5,
      instructions: 'Take with plenty of water',
    },
  ]);
  const [lifestyleAdvice, setLifestyleAdvice] = useState('');

  useEffect(() => {
    const fetchApt = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/appointments/${appointmentId}`);
        if (res.ok) {
          const data = await res.json();
          const apt = data.appointment;
          setAppointment(apt);

          if (apt.consultationNote) {
            setClinicalDiagnosis(apt.consultationNote.clinicalDiagnosis || '');
            setExaminationNotes(apt.consultationNote.examinationNotes || '');
            setFollowUpDate(apt.consultationNote.followUpDate || '');
            setFollowUpInstructions(apt.consultationNote.followUpInstructions || '');

            if (apt.consultationNote.vitals) {
              try {
                setVitals(JSON.parse(apt.consultationNote.vitals));
              } catch (e) {}
            }

            if (apt.consultationNote.prescription?.items) {
              try {
                setPrescriptionItems(JSON.parse(apt.consultationNote.prescription.items));
                setLifestyleAdvice(apt.consultationNote.prescription.lifestyleAdvice || '');
              } catch (e) {}
            }
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchApt();
  }, [appointmentId]);

  const handleAddMedicationRow = () => {
    setPrescriptionItems([
      ...prescriptionItems,
      {
        medicineName: '',
        dosage: '',
        frequency: '1-0-1',
        timing: 'After meals',
        durationDays: 5,
        instructions: '',
      },
    ]);
  };

  const handleRemoveMedicationRow = (idx: number) => {
    setPrescriptionItems(prescriptionItems.filter((_, i) => i !== idx));
  };

  const handleMedicationChange = (idx: number, field: string, value: any) => {
    const updated = [...prescriptionItems];
    (updated[idx] as any)[field] = value;
    setPrescriptionItems(updated);
  };

  const handleSubmitConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicalDiagnosis || !examinationNotes) {
      setErrorMessage('Clinical diagnosis and examination notes are required.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const filteredRx = prescriptionItems.filter((p) => p.medicineName.trim() !== '');

      const res = await fetch('/api/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentId,
          vitals,
          clinicalDiagnosis,
          examinationNotes,
          prescriptionItems: filteredRx,
          lifestyleAdvice,
          followUpDate: followUpDate || null,
          followUpInstructions,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit consultation notes.');
      }

      setSuccessMessage('Consultation notes saved & AI Patient-Friendly Care Plan successfully generated!');
      confetti({ particleCount: 80, spread: 60 });
      setTimeout(() => router.push('/doctor'), 2000);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-12 text-center text-slate-400 text-sm animate-pulse">
        Opening clinical consultation suite...
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="max-w-md mx-auto py-12 text-center text-sm text-slate-500">
        Appointment record not found.
      </div>
    );
  }

  let suggestedQuestions: string[] = [];
  try {
    suggestedQuestions = JSON.parse(appointment.preVisitSummary?.suggestedDoctorQuestions || '[]');
  } catch (e) {}

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/doctor')}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Clinical Consultation Room</h1>
            <p className="text-xs text-slate-500">
              Patient: <strong>{appointment.patient?.name}</strong> &bull; #{appointment.appointmentNumber}
            </p>
          </div>
        </div>

        {appointment.preVisitSummary && (
          <UrgencyBadge level={appointment.preVisitSummary.urgencyLevel} size="md" />
        )}
      </div>

      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-2xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Patient Intake & AI Pre-Visit Briefing Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-indigo-950 font-bold text-sm">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          <h3>Patient Intake & AI Pre-Consultation Summary</h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-2xl text-xs">
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Blood Group</span>
            <strong className="text-slate-800">{appointment.patient?.patientProfile?.bloodGroup || 'O+'}</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Allergies</span>
            <strong className="text-red-600">{appointment.patient?.patientProfile?.allergies || 'None'}</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Pain Scale</span>
            <strong className="text-slate-800 font-mono">{appointment.symptomReport?.painScale || 0}/10</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Duration</span>
            <strong className="text-slate-800">{appointment.symptomReport?.duration || 'Recent'}</strong>
          </div>
        </div>

        <div className="p-4 bg-indigo-50/70 rounded-2xl border border-indigo-100 space-y-2 text-xs">
          <div>
            <strong className="text-indigo-900 block text-[11px] uppercase tracking-wider mb-0.5">
              Chief Complaint Rationale
            </strong>
            <p className="text-slate-800 leading-relaxed font-medium">
              {appointment.preVisitSummary?.chiefComplaintSummary || appointment.symptomReport?.chiefComplaint}
            </p>
          </div>

          {/* AI Suggested Clinical Questions */}
          {suggestedQuestions.length > 0 && (
            <div className="pt-2">
              <strong className="text-indigo-900 block text-[11px] uppercase tracking-wider mb-1.5">
                Suggested Questions to Ask Patient:
              </strong>
              <ul className="space-y-1 text-slate-700">
                {suggestedQuestions.map((q, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-white/90 p-2 rounded-xl border border-indigo-100">
                    <span className="text-indigo-600 font-bold font-mono">Q{idx + 1}:</span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Doctor Examination & Prescription Form */}
      <form onSubmit={handleSubmitConsultation} className="space-y-6">
        {/* Vitals */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <Activity className="w-4 h-4 text-teal-600" />
            <h3>Patient Vitals at Examination</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Blood Pressure</label>
              <input
                type="text"
                value={vitals.bp}
                onChange={(e) => setVitals({ ...vitals, bp: e.target.value })}
                placeholder="120/80"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Pulse (bpm)</label>
              <input
                type="text"
                value={vitals.pulse}
                onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })}
                placeholder="72"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Temperature</label>
              <input
                type="text"
                value={vitals.temp}
                onChange={(e) => setVitals({ ...vitals, temp: e.target.value })}
                placeholder="98.6F"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Weight</label>
              <input
                type="text"
                value={vitals.weight}
                onChange={(e) => setVitals({ ...vitals, weight: e.target.value })}
                placeholder="70kg"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">SpO2</label>
              <input
                type="text"
                value={vitals.spO2}
                onChange={(e) => setVitals({ ...vitals, spO2: e.target.value })}
                placeholder="99%"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
          </div>
        </div>

        {/* Clinical Diagnosis & Notes */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <Stethoscope className="w-4 h-4 text-indigo-600" />
            <h3>Clinical Diagnosis & Observations</h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Primary Clinical Diagnosis *
              </label>
              <input
                type="text"
                required
                value={clinicalDiagnosis}
                onChange={(e) => setClinicalDiagnosis(e.target.value)}
                placeholder="e.g. Acute Bronchitis / Stage 1 Essential Hypertension"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Physical Examination & Clinical Notes *
              </label>
              <textarea
                required
                rows={3}
                value={examinationNotes}
                onChange={(e) => setExaminationNotes(e.target.value)}
                placeholder="Document respiratory auscultation, cardiovascular findings, abdominal exam, etc."
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Digital Prescription Builder */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <Pill className="w-4 h-4 text-indigo-600" />
              <h3>Digital Prescription & Medication Schedule</h3>
            </div>
            <button
              type="button"
              onClick={handleAddMedicationRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Medication</span>
            </button>
          </div>

          <div className="space-y-3">
            {prescriptionItems.map((item, idx) => (
              <div
                key={idx}
                className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 relative group"
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                  <span>Medicine #{idx + 1}</span>
                  {prescriptionItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMedicationRow(idx)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={item.medicineName}
                      onChange={(e) => handleMedicationChange(idx, 'medicineName', e.target.value)}
                      placeholder="Medicine Name (e.g. Amoxicillin)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div>
                    <input
                      type="text"
                      value={item.dosage}
                      onChange={(e) => handleMedicationChange(idx, 'dosage', e.target.value)}
                      placeholder="Dosage (e.g. 500mg)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div>
                    <select
                      value={item.frequency}
                      onChange={(e) => handleMedicationChange(idx, 'frequency', e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="1-0-1">1-0-1 (Twice Daily)</option>
                      <option value="1-1-1">1-1-1 (Thrice Daily)</option>
                      <option value="1-0-0">1-0-0 (Morning Only)</option>
                      <option value="0-0-1">0-0-1 (Night Only)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <input
                      type="text"
                      value={item.timing}
                      onChange={(e) => handleMedicationChange(idx, 'timing', e.target.value)}
                      placeholder="Timing (e.g. After meals)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      min="1"
                      value={item.durationDays}
                      onChange={(e) => handleMedicationChange(idx, 'durationDays', Number(e.target.value))}
                      placeholder="Duration in Days"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      value={item.instructions}
                      onChange={(e) => handleMedicationChange(idx, 'instructions', e.target.value)}
                      placeholder="Special Instructions"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Lifestyle & Dietary Advice
            </label>
            <input
              type="text"
              value={lifestyleAdvice}
              onChange={(e) => setLifestyleAdvice(e.target.value)}
              placeholder="e.g. Low sodium diet, 30 min daily walking, plenty of fluids"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Follow-up Plan */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <Calendar className="w-4 h-4 text-indigo-600" />
            <h3>Follow-up & Monitoring Instructions</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Recommended Follow-up Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Follow-up Instructions
              </label>
              <input
                type="text"
                value={followUpInstructions}
                onChange={(e) => setFollowUpInstructions(e.target.value)}
                placeholder="e.g. Return for repeat blood test in 2 weeks"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </div>

        {/* Submit & Generate AI Care Plan */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.push('/doctor')}
            className="px-5 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-2xl"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-bold rounded-2xl shadow-lg shadow-indigo-500/25 transition flex items-center gap-2"
          >
            {submitting ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>Translating & Generating AI Care Plan...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Submit Notes & Generate AI Care Plan</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

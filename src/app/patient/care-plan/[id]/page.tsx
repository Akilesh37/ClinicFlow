'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  FileText,
  Pill,
  Calendar,
  AlertTriangle,
  Heart,
  Stethoscope,
  Printer,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export default function CarePlanPage() {
  const router = useRouter();
  const params = useParams();
  const appointmentId = params.id as string;

  const [appointment, setAppointment] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCarePlan = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/appointments/${appointmentId}`);
        if (res.ok) {
          const data = await res.json();
          setAppointment(data.appointment);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchCarePlan();
  }, [appointmentId]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-12 text-center text-slate-400 text-sm animate-pulse">
        Loading personalized post-visit care plan...
      </div>
    );
  }

  if (!appointment || !appointment.postVisitSummary) {
    return (
      <div className="max-w-md mx-auto py-12 text-center space-y-4">
        <p className="text-sm text-slate-600">No care plan generated for this visit yet.</p>
        <button
          onClick={() => router.push('/patient')}
          className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-semibold"
        >
          Return to Portal
        </button>
      </div>
    );
  }

  const pvs = appointment.postVisitSummary;
  let simplifiedPrescriptions = [];
  let keyPrecautions = [];
  let whenToSeekEmergency = [];

  try {
    simplifiedPrescriptions = JSON.parse(pvs.simplifiedPrescription || '[]');
    keyPrecautions = JSON.parse(pvs.keyPrecautions || '[]');
    whenToSeekEmergency = JSON.parse(pvs.whenToSeekEmergency || '[]');
  } catch (e) {}

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/patient')}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition print:hidden"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Personalized Post-Visit Care Plan</h1>
            <p className="text-xs text-slate-500 font-medium">
              Consultation on {appointment.date} with {appointment.doctor?.name}
            </p>
          </div>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition print:hidden shadow-sm"
        >
          <Printer className="w-4 h-4 text-slate-500" />
          <span>Print / PDF</span>
        </button>
      </div>

      {/* Main Care Plan Card */}
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-8 print:border-none print:shadow-none print:p-0">
        {/* Doctor Summary Banner */}
        <div className="bg-teal-50/70 rounded-3xl p-6 border border-teal-200/70 space-y-3">
          <div className="flex items-center gap-2 text-teal-800 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-teal-600" />
            <span>Patient-Friendly Recovery Summary</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 leading-relaxed">
            {pvs.patientFriendlySummary}
          </p>
        </div>

        {/* Simplified Medication Schedule */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <Pill className="w-5 h-5 text-teal-600" />
            <h3>Your Medication Schedule</h3>
          </div>

          <div className="space-y-3">
            {simplifiedPrescriptions.map((rx: any, idx: number) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-900">{rx.medicine}</div>
                  <div className="text-xs text-teal-700 font-medium">{rx.when}</div>
                  <div className="text-xs text-slate-500">{rx.how}</div>
                </div>
                {rx.purpose && (
                  <div className="text-[11px] bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 sm:max-w-xs">
                    💡 {rx.purpose}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Precautions & Lifestyle */}
        {keyPrecautions.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h3>Recovery Instructions & Daily Precautions</h3>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
              {keyPrecautions.map((prec: string, idx: number) => (
                <li key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">&bull;</span>
                  <span>{prec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Danger Signs to Seek Emergency */}
        {whenToSeekEmergency.length > 0 && (
          <div className="p-5 bg-red-50 rounded-3xl border border-red-200 space-y-2">
            <div className="flex items-center gap-2 text-red-800 font-bold text-xs uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <span>When to Seek Immediate Emergency Attention</span>
            </div>
            <ul className="space-y-1 text-xs text-red-900">
              {whenToSeekEmergency.map((em: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2">
                  <span>⚠️</span>
                  <span>{em}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Follow-up Timeline */}
        {pvs.followUpInstructions && (
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs flex items-center gap-3">
            <Calendar className="w-5 h-5 text-teal-600 shrink-0" />
            <div>
              <strong className="text-slate-800 block">Follow-up Recommendation</strong>
              <span className="text-slate-600">{pvs.followUpInstructions}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

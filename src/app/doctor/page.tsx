'use client';

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  User,
  Stethoscope,
  ChevronRight,
  Sparkles,
  AlertCircle,
  CheckCircle,
  FileEdit,
  Flame,
  Search,
} from 'lucide-react';
import { UrgencyBadge } from '@/components/shared/UrgencyBadge';
import { useRouter } from 'next/navigation';

export default function DoctorSchedulePage() {
  const router = useRouter();
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSchedule = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/appointments?date=${selectedDate}`);
      if (res.ok) {
        const data = await res.json();
        setAppointments(data.appointments || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule();
  }, [selectedDate]);

  // Sort queue by urgency level (EMERGENCY -> HIGH -> MEDIUM -> LOW)
  const urgencyWeight: any = { EMERGENCY: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
  const sortedAppointments = [...appointments].sort((a, b) => {
    const uA = urgencyWeight[a.preVisitSummary?.urgencyLevel || 'LOW'] || 1;
    const uB = urgencyWeight[b.preVisitSummary?.urgencyLevel || 'LOW'] || 1;
    if (uB !== uA) return uB - uA;
    return a.startTime.localeCompare(b.startTime);
  });

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-900/80 text-indigo-200 text-xs font-semibold border border-indigo-700/50">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Doctor Clinical Schedule</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Patient Consultation Queue
          </h1>
          <p className="text-xs sm:text-sm text-indigo-200/90 font-normal">
            Prioritized clinical queue with AI triage urgency rankings, pre-visit summaries, and digital prescriptions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/doctor/leave"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-2xl text-xs font-bold border border-white/20 transition"
          >
            Manage Leave & Availability
          </a>
        </div>
      </div>

      {/* Date Filter & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="text-xs font-bold text-slate-700 uppercase">Consultation Date:</div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="px-3 py-1 rounded-full bg-slate-100 font-bold text-slate-700">
            Total Patients: {appointments.length}
          </span>
          <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 font-bold border border-red-200">
            High/Emergency:{' '}
            {
              appointments.filter((a) =>
                ['HIGH', 'EMERGENCY'].includes(a.preVisitSummary?.urgencyLevel)
              ).length
            }
          </span>
        </div>
      </div>

      {/* Patient Queue Cards */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center text-slate-400 text-sm animate-pulse">
            Loading patient queue...
          </div>
        ) : sortedAppointments.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-2">
            <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No appointments scheduled</h3>
            <p className="text-xs text-slate-400">There are no patient bookings for {selectedDate}.</p>
          </div>
        ) : (
          sortedAppointments.map((apt) => {
            const isCompleted = apt.status === 'COMPLETED';
            const urgency = apt.preVisitSummary?.urgencyLevel || 'LOW';

            return (
              <div
                key={apt.id}
                className={`bg-white rounded-3xl p-6 border transition-all space-y-4 shadow-sm hover:shadow-md ${
                  urgency === 'EMERGENCY' || urgency === 'HIGH'
                    ? 'border-red-300 hover:border-red-400'
                    : 'border-slate-200 hover:border-indigo-400'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
                      <User className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-base">{apt.patient?.name}</h3>
                        <span className="text-xs text-slate-400 font-mono">#{apt.appointmentNumber}</span>
                      </div>
                      <p className="text-xs text-slate-500 font-medium">
                        {apt.patient?.patientProfile?.gender || 'Patient'} &bull; Blood Group:{' '}
                        {apt.patient?.patientProfile?.bloodGroup || 'N/A'} &bull; Allergies:{' '}
                        <strong className="text-red-600 font-semibold">
                          {apt.patient?.patientProfile?.allergies || 'None recorded'}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <UrgencyBadge level={urgency} size="md" />
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        isCompleted
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {apt.status}
                    </span>
                  </div>
                </div>

                {/* Time & Chief Complaint */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Time Window</span>
                    <strong className="text-slate-800 font-semibold text-sm">
                      {apt.startTime} - {apt.endTime}
                    </strong>
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Patient Reported Symptoms
                    </span>
                    <p className="text-slate-800 font-medium leading-relaxed">
                      {apt.symptomReport?.chiefComplaint || 'Consultation inquiry'}
                    </p>
                  </div>
                </div>

                {/* Pre-Visit AI Briefing */}
                {apt.preVisitSummary && (
                  <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 text-xs space-y-2">
                    <div className="flex items-center gap-2 text-indigo-900 font-bold">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span>AI Pre-Visit Brief & Triage Rationale</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      {apt.preVisitSummary.chiefComplaintSummary}
                    </p>
                    {apt.preVisitSummary.redFlags && (
                      <div className="text-red-700 text-[11px] font-medium pt-1">
                        <strong>Red Flags:</strong>{' '}
                        {JSON.parse(apt.preVisitSummary.redFlags || '[]').join(', ') || 'None'}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Button */}
                <div className="flex justify-end pt-1">
                  <a
                    href={`/doctor/consultation/${apt.id}`}
                    className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm ${
                      isCompleted
                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    <FileEdit className="w-4 h-4" />
                    <span>{isCompleted ? 'Review / Edit Consultation Notes' : 'Enter Consultation Room'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  User,
  Stethoscope,
  Pill,
  CheckCircle,
  AlertCircle,
  FileText,
  Plus,
  RefreshCw,
  XCircle,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { UrgencyBadge } from '@/components/shared/UrgencyBadge';
import { generateGoogleCalendarUrl } from '@/lib/calendar/ics-generator';

export default function PatientDashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [medicationLogs, setMedicationLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAptForCancel, setSelectedAptForCancel] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [userRes, aptRes, medRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/appointments'),
        fetch(`/api/medication/log?date=${new Date().toISOString().split('T')[0]}`),
      ]);

      if (userRes.ok) {
        const u = await userRes.json();
        setUser(u.user);
      }
      if (aptRes.ok) {
        const a = await aptRes.json();
        setAppointments(a.appointments || []);
      }
      if (medRes.ok) {
        const m = await medRes.json();
        setMedicationLogs(m.logs || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleMedication = async (logId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'TAKEN' ? 'PENDING' : 'TAKEN';
    try {
      const res = await fetch('/api/medication/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logId, status: newStatus }),
      });
      if (res.ok) {
        setMedicationLogs((prev) =>
          prev.map((log) => (log.id === logId ? { ...log, status: newStatus } : log))
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCancelAppointment = async () => {
    if (!selectedAptForCancel) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/appointments/${selectedAptForCancel.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: cancelReason || 'Patient cancelled via portal' }),
      });
      if (res.ok) {
        setSelectedAptForCancel(null);
        setCancelReason('');
        await fetchData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const activeAppointments = appointments.filter(
    (a) => ['CONFIRMED', 'PENDING'].includes(a.status)
  );
  const leaveCancelledAppointments = appointments.filter(
    (a) => a.status === 'CANCELLED_DUE_TO_LEAVE' && a.priorityRescheduleToken
  );
  const pastAppointments = appointments.filter(
    (a) => ['COMPLETED', 'CANCELLED'].includes(a.status)
  );

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-teal-900 via-teal-800 to-teal-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-800/80 text-teal-200 text-xs font-semibold border border-teal-700/50">
            <span>Patient Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.name || 'Patient'}
          </h1>
          <p className="text-xs sm:text-sm text-teal-200/90 font-normal">
            Manage your consultations, track prescribed daily medications, and view AI post-visit summaries.
          </p>
        </div>

        <a
          href="/patient/book"
          className="inline-flex items-center gap-2 px-5 py-3 bg-teal-500 hover:bg-teal-400 text-teal-950 font-bold text-sm rounded-2xl shadow-lg transition-transform hover:scale-105"
        >
          <Plus className="w-4 h-4" />
          <span>Book Appointment</span>
        </a>
      </div>

      {/* Priority Reschedule Alert (if doctor took leave) */}
      {leaveCancelledAppointments.length > 0 && (
        <div className="bg-red-50 border-2 border-red-300 rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-red-800 font-bold text-base">
            <ShieldAlert className="w-5 h-5 text-red-600" />
            <span>Doctor Leave Notice - Priority Reschedule Required</span>
          </div>
          {leaveCancelledAppointments.map((apt) => (
            <div
              key={apt.id}
              className="bg-white rounded-2xl p-4 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="text-xs font-bold text-red-600 uppercase">
                  Appointment #{apt.appointmentNumber} Cancelled
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {apt.doctor?.name} is on leave on {apt.date} at {apt.startTime}
                </div>
                <div className="text-xs text-slate-500">
                  Reason: {apt.cancellationReason || 'Doctor unavailable'}
                </div>
              </div>
              <a
                href={`/patient/reschedule?token=${apt.priorityRescheduleToken}`}
                className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm shrink-0"
              >
                <span>Claim Priority Slot &rarr;</span>
              </a>
            </div>
          ))}
        </div>
      )}

      {/* Two-Column Grid: Active Appointments & Daily Medication Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Active & Upcoming Consultations */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-teal-600" />
              <h2 className="text-lg font-bold text-slate-900">Upcoming Appointments</h2>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              {activeAppointments.length} Active
            </span>
          </div>

          {loading ? (
            <div className="bg-white rounded-3xl p-12 text-center text-slate-400 text-sm border border-slate-200 animate-pulse">
              Loading your appointments...
            </div>
          ) : activeAppointments.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 space-y-4">
              <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mx-auto">
                <Calendar className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">No upcoming appointments</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Share your symptoms in advance and book a consultation with one of our specialized doctors.
                </p>
              </div>
              <a
                href="/patient/book"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-xl shadow-sm transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Book First Slot</span>
              </a>
            </div>
          ) : (
            <div className="space-y-4">
              {activeAppointments.map((apt) => {
                const gcalUrl = generateGoogleCalendarUrl({
                  title: `Consultation with ${apt.doctor?.name}`,
                  description: `Appointment #${apt.appointmentNumber}\nChief Complaint: ${apt.symptomReport?.chiefComplaint || 'Consultation'}`,
                  location: 'ClinicFlow Medical Center & Telehealth',
                  startDate: apt.date,
                  startTime: apt.startTime,
                  endDate: apt.date,
                  endTime: apt.endTime,
                  doctorName: apt.doctor?.name,
                  patientName: user?.name,
                });

                return (
                  <div
                    key={apt.id}
                    className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:border-teal-400 transition-all space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                          <Stethoscope className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-base">{apt.doctor?.name}</h3>
                          <p className="text-xs text-slate-500 font-medium">
                            {apt.doctor?.doctorProfile?.specialization} &bull; Fee: ${apt.doctor?.doctorProfile?.consultationFee}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs font-mono font-bold text-slate-400">
                          #{apt.appointmentNumber}
                        </span>
                        {apt.preVisitSummary && (
                          <UrgencyBadge level={apt.preVisitSummary.urgencyLevel} size="sm" />
                        )}
                      </div>
                    </div>

                    {/* Time & Date Badges */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-2xl text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Date</span>
                        <strong className="text-slate-800 font-semibold">{apt.date}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Time Window</span>
                        <strong className="text-slate-800 font-semibold">
                          {apt.startTime} - {apt.endTime}
                        </strong>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle className="w-3.5 h-3.5" /> Confirmed
                        </span>
                      </div>
                    </div>

                    {/* Pre-Visit AI Summary Preview */}
                    {apt.preVisitSummary && (
                      <div className="p-3.5 rounded-2xl bg-teal-50/60 border border-teal-100 text-xs space-y-1.5">
                        <div className="flex items-center justify-between text-teal-900 font-bold">
                          <span>AI Pre-Visit Brief for Doctor</span>
                          <span className="text-[10px] text-teal-700 font-mono">Ready on Chart</span>
                        </div>
                        <p className="text-slate-600 leading-relaxed line-clamp-2">
                          {apt.preVisitSummary.chiefComplaintSummary}
                        </p>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <a
                          href={gcalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
                        >
                          <Calendar className="w-3.5 h-3.5 text-teal-600" />
                          <span>Google Calendar</span>
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </a>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={`/patient/reschedule?appointmentId=${apt.id}`}
                          className="px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50 rounded-xl border border-teal-200 transition"
                        >
                          Reschedule
                        </a>
                        <button
                          onClick={() => setSelectedAptForCancel(apt)}
                          className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl border border-red-200 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 1 Col: Today's Medication Tracker */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-teal-600" />
              <h2 className="text-lg font-bold text-slate-900">Today's Dose Tracker</h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 font-mono">
              {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            {medicationLogs.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Pill className="w-5 h-5" />
                </div>
                <p className="text-xs text-slate-500 font-medium">No pending doses scheduled for today.</p>
                <p className="text-[11px] text-slate-400">
                  Prescriptions written by your doctor will automatically appear here with reminders.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {medicationLogs.map((log) => {
                  const isTaken = log.status === 'TAKEN';
                  return (
                    <div
                      key={log.id}
                      onClick={() => handleToggleMedication(log.id, log.status)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isTaken
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                          : 'bg-slate-50 border-slate-200 hover:border-teal-400 text-slate-900'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold flex items-center gap-2">
                          <span>{log.medicineName}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/80 border border-slate-200">
                            {log.dosage}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          {log.scheduledSlot} &bull; {log.scheduledTime}
                        </div>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform ${
                          isTaken
                            ? 'bg-emerald-600 text-white scale-110'
                            : 'border-2 border-slate-300 hover:border-teal-500'
                        }`}
                      >
                        {isTaken && <CheckCircle className="w-4 h-4" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Past Consultations & AI Care Plans */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-bold text-slate-800">Past Consultations & Summaries</h3>
            </div>

            {pastAppointments.length === 0 ? (
              <div className="p-4 bg-slate-50 rounded-2xl text-xs text-slate-400 text-center">
                No past visit records yet.
              </div>
            ) : (
              <div className="space-y-2">
                {pastAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-800">{apt.doctor?.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {apt.date} &bull; {apt.status}
                      </div>
                    </div>

                    {apt.postVisitSummary && (
                      <a
                        href={`/patient/care-plan/${apt.id}`}
                        className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0"
                      >
                        <span>View Care Plan</span>
                        <ChevronRight className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cancellation Modal */}
      {selectedAptForCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2 text-red-600 font-bold">
              <AlertCircle className="w-5 h-5" />
              <h3 className="text-lg text-slate-900">Cancel Appointment</h3>
            </div>
            <p className="text-xs text-slate-500">
              Are you sure you want to cancel your appointment with{' '}
              <strong>{selectedAptForCancel.doctor?.name}</strong> on {selectedAptForCancel.date} at{' '}
              {selectedAptForCancel.startTime}?
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Reason for Cancellation
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Schedule conflict, feeling better, etc."
                rows={3}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedAptForCancel(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Keep Appointment
              </button>
              <button
                onClick={handleCancelAppointment}
                disabled={actionLoading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm"
              >
                {actionLoading ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

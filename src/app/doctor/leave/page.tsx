'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Clock,
  ArrowLeft,
  ShieldAlert,
  CalendarOff,
  UserCheck,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function DoctorLeavePage() {
  const router = useRouter();

  const todayStr = new Date().toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [reason, setReason] = useState('Medical Conference / Vacation');
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingLeaves, setFetchingLeaves] = useState(true);
  const [resultSummary, setResultSummary] = useState<any>(null);
  const [error, setError] = useState('');

  const fetchLeaves = async () => {
    setFetchingLeaves(true);
    try {
      const res = await fetch('/api/doctor-leave');
      if (res.ok) {
        const data = await res.json();
        setLeaves(data.leaves || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFetchingLeaves(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResultSummary(null);

    try {
      const res = await fetch('/api/doctor-leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startDate,
          endDate,
          reason,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit leave.');
      }

      setResultSummary(data.result);
      confetti({ particleCount: 60, spread: 50 });
      await fetchLeaves();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/doctor')}
          className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Doctor Leave & Availability Center</h1>
          <p className="text-xs text-slate-500">
            Submit leave requests with automated patient conflict resolution and priority reschedule passes.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Result Notification Card */}
      {resultSummary && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-6 space-y-3 animate-fade-in">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-base">
            <ShieldAlert className="w-5 h-5 text-amber-600" />
            <span>Leave Confirmed & Conflict Engine Executed</span>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            Leave recorded for <strong>{resultSummary.startDate}</strong> to <strong>{resultSummary.endDate}</strong>.
            A total of <strong>{resultSummary.affectedAppointmentsCount} overlapping patient appointments</strong> were
            automatically transitioned and issued VIP priority reschedule links.
          </p>

          {resultSummary.affectedPatients?.length > 0 && (
            <div className="bg-white rounded-2xl p-4 border border-amber-200 space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Notified Affected Patients:
              </h4>
              <div className="space-y-1 text-xs text-slate-600">
                {resultSummary.affectedPatients.map((p: any) => (
                  <div key={p.appointmentId} className="flex justify-between py-1 border-b border-slate-100">
                    <span>
                      <strong>{p.patientName}</strong> ({p.date} at {p.time})
                    </span>
                    <span className="font-mono text-teal-700 font-bold">{p.priorityToken}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left: Request Leave Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <CalendarOff className="w-5 h-5 text-indigo-600" />
            <h3>Request Leave Days</h3>
          </div>

          <form onSubmit={handleApplyLeave} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Leave Start Date *
              </label>
              <input
                type="date"
                min={todayStr}
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Leave End Date *
              </label>
              <input
                type="date"
                min={startDate}
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Reason for Leave *
              </label>
              <textarea
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Annual Medical Conference, Personal Vacation, Emergency"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-500 text-[11px] space-y-1">
              <strong className="text-slate-700 block">Conflict Handling Mechanism:</strong>
              <p>
                Any existing bookings on these dates will be automatically cancelled with an emergency notice and
                patients will receive a 1-click priority reschedule token via email.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/20 transition flex items-center justify-center gap-2"
            >
              {loading ? 'Executing Conflict Engine...' : 'Confirm Leave & Notify Patients'}
            </button>
          </form>
        </div>

        {/* Right: Leave History */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <Clock className="w-5 h-5 text-indigo-600" />
            <h3>Recorded Leaves</h3>
          </div>

          {fetchingLeaves ? (
            <div className="py-8 text-center text-slate-400 text-xs animate-pulse">Loading leave history...</div>
          ) : leaves.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">No leave records registered.</div>
          ) : (
            <div className="space-y-3">
              {leaves.map((l) => (
                <div
                  key={l.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
                >
                  <div className="flex justify-between items-center font-bold text-slate-800">
                    <span>
                      {l.startDate} &rarr; {l.endDate}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px]">
                      {l.status}
                    </span>
                  </div>
                  <p className="text-slate-600 font-medium">{l.reason}</p>
                  <div className="text-[11px] text-slate-400">
                    Impacted Appointments: <strong>{l.affectedAppointmentsCount}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

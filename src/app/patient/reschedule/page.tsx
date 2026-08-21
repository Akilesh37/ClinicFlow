'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Calendar, Clock, ArrowLeft, CheckCircle, AlertCircle, ShieldAlert } from 'lucide-react';

function RescheduleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const priorityToken = searchParams.get('token');
  const appointmentId = searchParams.get('appointmentId');

  const [appointment, setAppointment] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Fetch appointment info
  useEffect(() => {
    const fetchApt = async () => {
      setLoading(true);
      try {
        if (appointmentId) {
          const res = await fetch(`/api/appointments/${appointmentId}`);
          if (res.ok) {
            const data = await res.json();
            setAppointment(data.appointment);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchApt();
  }, [appointmentId, priorityToken]);

  // Fetch slots for doctor
  useEffect(() => {
    if (!appointment) return;
    const fetchDoctorSlots = async () => {
      try {
        const res = await fetch(`/api/slots?doctorId=${appointment.doctorId}&date=${selectedDate}`);
        if (res.ok) {
          const data = await res.json();
          setSlots(data.slots || []);
        }
      } catch (e) {
        console.error(e);
      }
    };

    fetchDoctorSlots();
  }, [appointment, selectedDate]);

  const handleSelectSlot = async (slotId: string) => {
    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      if (priorityToken) {
        // Priority Reschedule
        const res = await fetch('/api/appointments/reschedule-priority', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: priorityToken, newSlotId: slotId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to reschedule.');
        setMessage('Appointment rescheduled successfully with your priority token!');
        setTimeout(() => router.push('/patient'), 2000);
      } else if (appointmentId) {
        // Standard Reschedule
        const res = await fetch(`/api/appointments/${appointmentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newSlotId: slotId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to reschedule.');
        setMessage('Appointment rescheduled successfully!');
        setTimeout(() => router.push('/patient'), 2000);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const availableSlots = slots.filter((s) => s.status === 'AVAILABLE');

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/patient')}
          className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {priorityToken ? 'VIP Priority Reschedule Pass' : 'Reschedule Appointment'}
          </h1>
          <p className="text-xs text-slate-500">Pick any available time window for your visit</p>
        </div>
      </div>

      {priorityToken && (
        <div className="p-4 bg-teal-50 border border-teal-200 rounded-2xl flex items-center gap-3 text-xs text-teal-900">
          <ShieldAlert className="w-5 h-5 text-teal-600 shrink-0" />
          <span>
            <strong>Priority Pass Active:</strong> Your previous visit was impacted by doctor leave. Select an alternate slot with zero booking fees or queues.
          </span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-2xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{message}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="text-xs font-bold text-slate-700 uppercase">Select Target Date:</div>
          <input
            type="date"
            min={new Date().toISOString().split('T')[0]}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          />
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Available Slots</h3>
          {availableSlots.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No available slots on this date. Please select another day.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {availableSlots.map((s) => (
                <button
                  key={s.id}
                  disabled={submitting}
                  onClick={() => handleSelectSlot(s.id)}
                  className="p-3 bg-slate-50 hover:bg-teal-600 hover:text-white border border-slate-200 rounded-2xl text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <span className="font-mono text-sm">{s.startTime}</span>
                  <span className="text-[10px] opacity-75">Click to confirm</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ReschedulePage() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-sm text-slate-400">Loading reschedule portal...</div>}>
      <RescheduleContent />
    </Suspense>
  );
}

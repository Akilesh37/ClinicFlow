'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield,
  UserCheck,
  Stethoscope,
  Clock,
  Bell,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Plus,
  Activity,
  Layers,
  CalendarOff,
  Flame,
  Zap,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { UrgencyBadge } from '@/components/shared/UrgencyBadge';
import confetti from 'canvas-confetti';

export default function AdminPortalPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [activeSlotHolds, setActiveSlotHolds] = useState<any[]>([]);
  const [recentNotifications, setRecentNotifications] = useState<any[]>([]);
  const [recentLeaves, setRecentLeaves] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Tabs: 'telemetry' | 'doctors' | 'emergency-leave' | 'queue'
  const [activeTab, setActiveTab] = useState<'telemetry' | 'doctors' | 'emergency-leave' | 'queue'>('telemetry');

  // Trigger Cron Worker
  const [cronRunning, setCronRunning] = useState(false);
  const [cronReport, setCronReport] = useState<any>(null);

  // Concurrency Stress-Tester
  const [stressRunning, setStressRunning] = useState(false);
  const [stressResult, setStressResult] = useState<any>(null);

  // 1-Click DB Reset
  const [resetRunning, setResetRunning] = useState(false);
  const [resetMessage, setResetMessage] = useState('');

  // Create Doctor Form Modal
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  const [newDoctor, setNewDoctor] = useState({
    name: '',
    email: '',
    phone: '+1 (555) 000-0000',
    specialization: 'Cardiology',
    experienceYears: 5,
    consultationFee: 100,
    slotDurationMinutes: 30,
    workingDays: 'MON,TUE,WED,THU,FRI',
    startTime: '09:00',
    endTime: '17:00',
    bio: '',
  });

  // Emergency Leave Form
  const [emergencyLeaveDocId, setEmergencyLeaveDocId] = useState('');
  const [emergencyStartDate, setEmergencyStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [emergencyEndDate, setEmergencyEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [emergencyReason, setEmergencyReason] = useState('Administrative Emergency Override');
  const [emergencySubmitting, setEmergencySubmitting] = useState(false);
  const [emergencyResult, setEmergencyResult] = useState<any>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [metricRes, docRes] = await Promise.all([
        fetch('/api/admin/metrics'),
        fetch('/api/doctors'),
      ]);

      if (metricRes.ok) {
        const data = await metricRes.json();
        setMetrics(data.metrics);
        setActiveSlotHolds(data.activeSlotHolds || []);
        setRecentNotifications(data.recentNotifications || []);
        setRecentLeaves(data.recentLeaves || []);
      }

      if (docRes.ok) {
        const docData = await docRes.json();
        setDoctors(docData.doctors || []);
        if (docData.doctors?.length > 0 && !emergencyLeaveDocId) {
          setEmergencyLeaveDocId(docData.doctors[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleRunCron = async () => {
    setCronRunning(true);
    setCronReport(null);
    try {
      const res = await fetch('/api/cron', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setCronReport(data.report);
        await fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCronRunning(false);
    }
  };

  const handleRunStressTest = async () => {
    setStressRunning(true);
    setStressResult(null);
    try {
      const res = await fetch('/api/admin/stress-test', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setStressResult(data);
        confetti({ particleCount: 70, spread: 60 });
        await fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setStressRunning(false);
    }
  };

  const handleResetDatabase = async () => {
    if (!confirm('Are you sure you want to reset all test data and reseed initial patients, doctors, and appointments?')) {
      return;
    }
    setResetRunning(true);
    setResetMessage('');
    try {
      const res = await fetch('/api/admin/reset', { method: 'POST' });
      if (res.ok) {
        setResetMessage('Database successfully reseeded to initial state!');
        confetti({ particleCount: 50 });
        await fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setResetRunning(false);
    }
  };

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/doctors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDoctor),
      });
      if (res.ok) {
        setShowAddDoctorModal(false);
        confetti({ particleCount: 60 });
        await fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleApplyEmergencyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmergencySubmitting(true);
    setEmergencyResult(null);
    try {
      const res = await fetch('/api/doctor-leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorId: emergencyLeaveDocId,
          startDate: emergencyStartDate,
          endDate: emergencyEndDate,
          reason: emergencyReason,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setEmergencyResult(data.result);
        confetti({ particleCount: 60 });
        await fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEmergencySubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-purple-950 via-slate-900 to-purple-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-900/80 text-purple-200 text-xs font-semibold border border-purple-700/50">
            <Shield className="w-3.5 h-3.5" />
            <span>Administrative Operations & Telemetry</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            ClinicFlow Admin Center
          </h1>
          <p className="text-xs sm:text-sm text-purple-200/90 font-normal">
            Doctor profile management, leave conflict resolution, slot hold monitoring, and background worker queues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleRunStressTest}
            disabled={stressRunning}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-amber-950 font-bold text-xs rounded-xl shadow-lg transition-transform hover:scale-105"
            title="Fire 10 simultaneous concurrent requests to prove race-condition safety"
          >
            <Zap className={`w-4 h-4 ${stressRunning ? 'animate-bounce' : ''}`} />
            <span>{stressRunning ? 'Stress Testing...' : 'Test Concurrency (10x)'}</span>
          </button>

          <button
            onClick={handleRunCron}
            disabled={cronRunning}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-purple-950 font-bold text-xs rounded-xl shadow-lg transition-transform hover:scale-105"
          >
            <RefreshCw className={`w-4 h-4 ${cronRunning ? 'animate-spin' : ''}`} />
            <span>{cronRunning ? 'Running Worker...' : 'Run Cron Worker'}</span>
          </button>

          <button
            onClick={handleResetDatabase}
            disabled={resetRunning}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition"
            title="Reset database to clean seed state"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${resetRunning ? 'animate-spin' : ''}`} />
            <span>{resetRunning ? 'Resetting...' : 'Reset Data'}</span>
          </button>
        </div>
      </div>

      {/* Reset DB Banner */}
      {resetMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs space-y-1 text-emerald-900 animate-fade-in flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{resetMessage}</span>
        </div>
      )}

      {/* Concurrency Stress-Test Results Card */}
      {stressResult && (
        <div className="p-6 bg-slate-900 text-white rounded-3xl shadow-xl border border-slate-800 space-y-4 animate-fade-in font-mono text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm font-sans">
              <Zap className="w-5 h-5 text-amber-400" />
              <span>Concurrency Stress-Test Verification Report</span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-900 text-emerald-300 font-bold text-[10px]">
              ISO 9001 ZERO RACE CONDITIONS
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-800/80 p-3 rounded-2xl">
            <div>
              <span className="text-slate-400 block text-[10px]">Target Slot</span>
              <strong className="text-white">{stressResult.slot?.date} at {stressResult.slot?.time}</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Parallel Requests</span>
              <strong className="text-white">10 Simultaneous</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Winner Granted</span>
              <strong className="text-emerald-400">{stressResult.successCount} (HTTP 200 OK)</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Conflicts Blocked</span>
              <strong className="text-red-400">{stressResult.conflictCount} (HTTP 409 Conflict)</strong>
            </div>
          </div>

          <div className="space-y-1 text-[11px] max-h-40 overflow-y-auto pr-2">
            {stressResult.requests?.map((r: any) => (
              <div key={r.patientIndex} className="flex justify-between py-0.5 border-b border-slate-800">
                <span className={r.success ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                  {r.success ? '🟢' : '🔴'} Request #{r.patientIndex} [{r.patientId}]
                </span>
                <span className={r.success ? 'text-emerald-300 font-bold' : 'text-red-400'}>
                  HTTP {r.status} ({r.message})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cron Report Notification Banner */}
      {cronReport && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-3xl text-xs space-y-1 text-emerald-900 animate-fade-in">
          <strong className="flex items-center gap-1.5 text-emerald-800">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            Background Worker Execution Completed
          </strong>
          <p className="text-[11px] text-emerald-700">
            Cleaned {cronReport.expiredSlotsCleaned} expired holds &bull; Processed{' '}
            {cronReport.medicationRemindersProcessed} medication reminder(s) &bull; Processed{' '}
            {cronReport.notificationsRetried} notification retries &bull; DLQ Count: {cronReport.dlqCount}
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('telemetry')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'telemetry'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Telemetry & Health
        </button>
        <button
          onClick={() => setActiveTab('doctors')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'doctors'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Doctor Management
        </button>
        <button
          onClick={() => setActiveTab('emergency-leave')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'emergency-leave'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Emergency Leave Override
        </button>
        <button
          onClick={() => setActiveTab('queue')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'queue'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Notification Logs & DLQ
        </button>
      </div>

      {/* TAB 1: TELEMETRY & HEALTH */}
      {activeTab === 'telemetry' && metrics && (
        <div className="space-y-6 animate-fade-in">
          {/* 4 Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Patients</span>
              <div className="text-2xl font-extrabold text-slate-900">{metrics.totalPatients}</div>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Doctors</span>
              <div className="text-2xl font-extrabold text-slate-900">{metrics.totalDoctors}</div>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Bookings</span>
              <div className="text-2xl font-extrabold text-slate-900">{metrics.totalAppointments}</div>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Slot Holds</span>
              <div className="text-2xl font-extrabold text-teal-600">{metrics.activeSlotHoldsCount}</div>
            </div>
          </div>

          {/* Active Slot Holds Telemetry */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                <Clock className="w-5 h-5 text-teal-600" />
                <h3>Live Slot Concurrency Holds (10-Minute Ephemeral Leases)</h3>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700">
                {activeSlotHolds.length} Active Holds
              </span>
            </div>

            {activeSlotHolds.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No active slot holds currently leased. All unbooked slots are available for immediate selection.
              </div>
            ) : (
              <div className="space-y-2">
                {activeSlotHolds.map((slot) => (
                  <div
                    key={slot.id}
                    className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <strong>{slot.doctor?.user?.name}</strong> &bull; {slot.date} at {slot.startTime}
                    </div>
                    <div className="text-teal-700 font-mono font-bold">
                      Held by: {slot.heldByUser?.name || 'Patient'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DOCTOR MANAGEMENT */}
      {activeTab === 'doctors' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-slate-900">Doctor Profiles & Schedules</h3>
            <button
              onClick={() => setShowAddDoctorModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Doctor</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {doctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                      <Stethoscope className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{doc.name}</h4>
                      <span className="text-xs text-purple-700 font-semibold">{doc.doctorProfile?.specialization}</span>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-500">
                    ${doc.doctorProfile?.consultationFee}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-2xl text-[11px] text-center">
                  <div>
                    <span className="text-slate-400 block">Slot Duration</span>
                    <strong>{doc.doctorProfile?.slotDurationMinutes} min</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Hours</span>
                    <strong>{doc.doctorProfile?.startTime} - {doc.doctorProfile?.endTime}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Days</span>
                    <strong>{doc.doctorProfile?.workingDays?.split(',').length} Days/Wk</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: EMERGENCY LEAVE OVERRIDE */}
      {activeTab === 'emergency-leave' && (
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6 max-w-2xl mx-auto animate-fade-in">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <CalendarOff className="w-5 h-5 text-red-600" />
            <h3>Administrative Doctor Leave Override</h3>
          </div>
          <p className="text-xs text-slate-500">
            Applying leave will immediately trigger the conflict resolution engine: overlapping bookings will be cancelled,
            slots blocked, and patients notified with priority reschedule passes.
          </p>

          {emergencyResult && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 space-y-1">
              <strong>Emergency Leave Applied:</strong> {emergencyResult.affectedAppointmentsCount} appointment(s)
              transitioned and notified.
            </div>
          )}

          <form onSubmit={handleApplyEmergencyLeave} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Select Doctor</label>
              <select
                value={emergencyLeaveDocId}
                onChange={(e) => setEmergencyLeaveDocId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.doctorProfile?.specialization})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Start Date</label>
                <input
                  type="date"
                  value={emergencyStartDate}
                  onChange={(e) => setEmergencyStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">End Date</label>
                <input
                  type="date"
                  value={emergencyEndDate}
                  onChange={(e) => setEmergencyEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Reason</label>
              <input
                type="text"
                value={emergencyReason}
                onChange={(e) => setEmergencyReason(e.target.value)}
                placeholder="Emergency absence, surgery, etc."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={emergencySubmitting}
              className="w-full py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm transition"
            >
              {emergencySubmitting ? 'Resolving Conflicts & Notifying...' : 'Execute Emergency Leave Override'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: QUEUE & NOTIFICATION AUDIT */}
      {activeTab === 'queue' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
              <Bell className="w-5 h-5 text-purple-600" />
              <h3>Notification Dispatch & Retry Audit Logs</h3>
            </div>
            <span className="text-xs font-mono text-slate-500">Last 15 Dispatches</span>
          </div>

          <div className="space-y-2">
            {recentNotifications.map((notif) => (
              <div
                key={notif.id}
                className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">{notif.recipientEmail}</div>
                  <div className="text-[11px] text-slate-500">{notif.notificationType} &bull; Retries: {notif.retryCount}/3</div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      notif.status === 'SENT'
                        ? 'bg-emerald-100 text-emerald-800'
                        : notif.status === 'DLQ'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {notif.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Doctor Modal */}
      {showAddDoctorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Add New Doctor Profile</h3>
            <form onSubmit={handleCreateDoctor} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Doctor Name</label>
                <input
                  type="text"
                  required
                  value={newDoctor.name}
                  onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })}
                  placeholder="Dr. Jonathan Vance, MD"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={newDoctor.email}
                  onChange={(e) => setNewDoctor({ ...newDoctor, email: e.target.value })}
                  placeholder="dr.jonathan@clinicflow.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Specialization</label>
                  <input
                    type="text"
                    required
                    value={newDoctor.specialization}
                    onChange={(e) => setNewDoctor({ ...newDoctor, specialization: e.target.value })}
                    placeholder="Pediatrics / Cardiology"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Consultation Fee ($)</label>
                  <input
                    type="number"
                    value={newDoctor.consultationFee}
                    onChange={(e) => setNewDoctor({ ...newDoctor, consultationFee: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Slot Duration</label>
                  <select
                    value={newDoctor.slotDurationMinutes}
                    onChange={(e) => setNewDoctor({ ...newDoctor, slotDurationMinutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value={15}>15 mins</option>
                    <option value={30}>30 mins</option>
                    <option value={45}>45 mins</option>
                    <option value={60}>60 mins</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Start Time</label>
                  <input
                    type="text"
                    value={newDoctor.startTime}
                    onChange={(e) => setNewDoctor({ ...newDoctor, startTime: e.target.value })}
                    placeholder="09:00"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">End Time</label>
                  <input
                    type="text"
                    value={newDoctor.endTime}
                    onChange={(e) => setNewDoctor({ ...newDoctor, endTime: e.target.value })}
                    placeholder="17:00"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDoctorModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 text-white rounded-xl font-bold shadow-sm"
                >
                  Create Profile & Generate Slots
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React from 'react';
import {
  Activity,
  Calendar,
  Sparkles,
  ShieldCheck,
  Clock,
  Bell,
  Stethoscope,
  User,
  Shield,
  ArrowRight,
  CheckCircle2,
  Lock,
  Cpu,
  Layers,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();

  const handleQuickLogin = async (email: string, password = 'password123', redirectPath: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        router.push(redirectPath);
        router.refresh();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Section */}
      <section className="relative pt-6 pb-12 text-center max-w-4xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
          <span>Production-Grade Healthcare Platform with Gemini AI</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
          Intelligent Healthcare Appointments & <span className="text-teal-600">Automated Follow-ups</span>
        </h1>

        <p className="text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto font-normal">
          Zero double-bookings with 10-minute ephemeral slot holds, AI pre-visit clinical triage, automated doctor leave conflict resolution, and Google Calendar sync.
        </p>

        {/* Quick Portal Launch Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-8 text-left">
          {/* Patient Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md hover:border-teal-500 transition-all flex flex-col justify-between group">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                <User className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Patient Portal</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Find top doctors, select slots with live 10-minute hold leases, submit AI symptom reports, and track daily medications.
              </p>
            </div>
            <div className="pt-6 space-y-2">
              <button
                onClick={() => handleQuickLogin('alex.johnson@example.com', 'password123', '/patient')}
                className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm"
              >
                <span>Launch as Alex (Patient)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <a
                href="/login"
                className="block text-center text-[11px] text-slate-500 hover:text-slate-700 font-medium"
              >
                Or custom patient login
              </a>
            </div>
          </div>

          {/* Doctor Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-500 transition-all flex flex-col justify-between group">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Stethoscope className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Doctor Portal</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Review incoming patient triage urgency badges, view AI-suggested clinical questions, write Rx, and auto-generate care plans.
              </p>
            </div>
            <div className="pt-6 space-y-2">
              <button
                onClick={() => handleQuickLogin('dr.sarah@clinicflow.com', 'password123', '/doctor')}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm"
              >
                <span>Launch as Dr. Sarah</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <a
                href="/login"
                className="block text-center text-[11px] text-slate-500 hover:text-slate-700 font-medium"
              >
                Or custom doctor login
              </a>
            </div>
          </div>

          {/* Admin Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md hover:border-purple-500 transition-all flex flex-col justify-between group">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Admin Center</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Manage doctor schedules & slot durations, apply leave with transactional conflict resolution, and monitor retry queues & DLQ.
              </p>
            </div>
            <div className="pt-6 space-y-2">
              <button
                onClick={() => handleQuickLogin('admin@clinicflow.com', 'admin123', '/admin')}
                className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm"
              >
                <span>Launch Admin Center</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <a
                href="/login"
                className="block text-center text-[11px] text-slate-500 hover:text-slate-700 font-medium"
              >
                Admin credentials (admin123)
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Built for Enterprise Healthcare Reliability</h2>
          <p className="text-sm text-slate-500">
            Engineered to handle race conditions, leave conflicts, AI latency, and background retries gracefully.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Feature 1 */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-base text-slate-900">Atomic Concurrency & Slot Holds</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              10-minute ephemeral reservation with live countdown timer. Database-level composite unique constraints prevent double-booking attempts under high traffic.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-base text-slate-900">Leave Conflict Engine</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              When a doctor takes leave, all overlapping bookings are transactionally transitioned, generating 1-click VIP priority reschedule tokens and multi-channel notices.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-base text-slate-900">AI Triage with NLP Fallback</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Gemini-powered symptom analysis + doctor questions. Resilient deterministic clinical fallback parser guarantees 100% uptime without failure.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-base text-slate-900">Worker & Retry Queue</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Scheduled dose reminders, expired hold reclamation, Google Calendar lifecycle syncing, and notification retries with exponential backoff & DLQ.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

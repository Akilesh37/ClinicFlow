'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/navigation';
import { useRouter, usePathname } from 'next/navigation';
import {
  Activity,
  Calendar,
  User,
  LogOut,
  Stethoscope,
  Shield,
  Pill,
  Menu,
  X,
  Sparkles,
  RefreshCw,
  Mail,
} from 'lucide-react';
import { VirtualInboxModal } from './VirtualInboxModal';

export const Navbar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDemoSwitcher, setShowDemoSwitcher] = useState(false);
  const [showVirtualInbox, setShowVirtualInbox] = useState(false);

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
      } else {
        setCurrentUser(null);
      }
    } catch (e) {
      setCurrentUser(null);
    }
  };

  useEffect(() => {
    fetchUser();
  }, [pathname]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setCurrentUser(null);
    router.push('/login');
    router.refresh();
  };

  const handleQuickLogin = async (email: string, password = 'password123') => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        setShowDemoSwitcher(false);
        if (data.user.role === 'ADMIN') router.push('/admin');
        else if (data.user.role === 'DOCTOR') router.push('/doctor');
        else router.push('/patient');
        router.refresh();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const isAuthPage = pathname === '/login' || pathname === '/register';

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-8">
            <a href="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 to-teal-400 flex items-center justify-center text-white shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-lg text-slate-900 tracking-tight flex items-center gap-1.5">
                  ClinicFlow <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-teal-100 text-teal-800">AI</span>
                </span>
                <span className="text-[10px] text-slate-500 block -mt-1 font-medium tracking-wide">Healthcare Manager</span>
              </div>
            </a>

            {/* Portal Navigation Links */}
            {currentUser && (
              <div className="hidden md:flex items-center gap-1">
                {currentUser.role === 'PATIENT' && (
                  <>
                    <a
                      href="/patient"
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                        pathname === '/patient' ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      Dashboard
                    </a>
                    <a
                      href="/patient/book"
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                        pathname === '/patient/book' ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      Book Appointment
                    </a>
                  </>
                )}

                {currentUser.role === 'DOCTOR' && (
                  <>
                    <a
                      href="/doctor"
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                        pathname === '/doctor' ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      Clinical Schedule
                    </a>
                    <a
                      href="/doctor/leave"
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                        pathname === '/doctor/leave' ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      Leave & Availability
                    </a>
                  </>
                )}

                {currentUser.role === 'ADMIN' && (
                  <>
                    <a
                      href="/admin"
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                        pathname === '/admin' ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      Admin Center
                    </a>
                    <a
                      href="/patient"
                      className="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    >
                      Patient View
                    </a>
                    <a
                      href="/doctor"
                      className="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    >
                      Doctor View
                    </a>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Virtual Email Inbox Inspector */}
            <button
              onClick={() => setShowVirtualInbox(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition shadow-sm"
              title="Inspect rendered HTML emails (Confirmations, Doctor Leave notices, Medication reminders)"
            >
              <Mail className="w-3.5 h-3.5 text-teal-600" />
              <span className="hidden sm:inline">Virtual Inbox</span>
            </button>

            {/* Quick Demo Switcher Trigger */}
            <button
              onClick={() => setShowDemoSwitcher(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition shadow-sm"
              title="Quickly switch between Patient, Doctor, and Admin personas"
            >
              <RefreshCw className="w-3.5 h-3.5 text-teal-600" />
              <span className="hidden sm:inline">Switch Demo Role</span>
            </button>

            {currentUser ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-sm font-semibold text-slate-900 leading-tight">{currentUser.name}</span>
                  <span className="text-[11px] font-medium text-teal-600 uppercase tracking-wider">{currentUser.role}</span>
                </div>

                <button
                  onClick={handleLogout}
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : !isAuthPage ? (
              <div className="flex items-center gap-2">
                <a
                  href="/login"
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
                >
                  Log In
                </a>
                <a
                  href="/register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition"
                >
                  Register
                </a>
              </div>
            ) : null}

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Demo Switcher Modal */}
      {showDemoSwitcher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 relative">
            <button
              onClick={() => setShowDemoSwitcher(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 mb-1 text-teal-600">
              <Sparkles className="w-5 h-5" />
              <h3 className="text-lg font-bold text-slate-900">Instant Demo Persona Switcher</h3>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Click any role to test its full portal, workflows, and permissions immediately without typing.
            </p>

            <div className="space-y-3">
              {/* Patient */}
              <button
                onClick={() => handleQuickLogin('alex.johnson@example.com')}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 transition group flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Alex Johnson (Patient)</div>
                    <div className="text-xs text-slate-500">Book slots, AI pre-visit symptoms, medication tracker</div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-teal-600 group-hover:translate-x-0.5 transition-transform">Launch &rarr;</span>
              </button>

              {/* Doctor */}
              <button
                onClick={() => handleQuickLogin('dr.sarah@clinicflow.com')}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 transition group flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Dr. Sarah Jenkins (Doctor)</div>
                    <div className="text-xs text-slate-500">Cardiology, triage queue, AI consultation notes & Rx</div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">Launch &rarr;</span>
              </button>

              {/* Admin */}
              <button
                onClick={() => handleQuickLogin('admin@clinicflow.com', 'admin123')}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 transition group flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Dr. Eleanor Vance (Admin)</div>
                    <div className="text-xs text-slate-500">Doctor profiles, leave conflicts, queue telemetry, DLQ</div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-purple-600 group-hover:translate-x-0.5 transition-transform">Launch &rarr;</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Virtual Inbox Modal */}
      <VirtualInboxModal
        isOpen={showVirtualInbox}
        onClose={() => setShowVirtualInbox(false)}
      />
    </nav>
  );
};

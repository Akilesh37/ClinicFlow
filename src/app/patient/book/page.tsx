'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  Stethoscope,
  Sparkles,
  AlertCircle,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Search,
  Filter,
  Flame,
  ShieldCheck,
  Download,
  ExternalLink,
} from 'lucide-react';
import { CountdownTimer } from '@/components/shared/CountdownTimer';
import { UrgencyBadge } from '@/components/shared/UrgencyBadge';
import confetti from 'canvas-confetti';

export default function BookAppointmentPage() {
  const router = useRouter();

  // Wizard Steps: 1 = Select Doctor, 2 = Select Slot (Holds 10m), 3 = Symptom Intake, 4 = AI Triage Review, 5 = Confirmed
  const [currentStep, setCurrentStep] = useState(1);

  // Doctors & Filtering
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);

  // Dates & Slots
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [slots, setSlots] = useState<any[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [heldSlot, setHeldSlot] = useState<any>(null);
  const [holdTimerSeconds, setHoldTimerSeconds] = useState(600); // 10 mins

  // Symptoms & AI Triage
  const [symptoms, setSymptoms] = useState({
    chiefComplaint: '',
    duration: '3 days',
    painScale: 4,
    symptomsList: '',
    allergies: '',
    currentMedications: '',
  });
  const [triageAnalysis, setTriageAnalysis] = useState<any>(null);
  const [analyzingTriage, setAnalyzingTriage] = useState(false);

  // Final Booking State
  const [bookingLoading, setBookingLoading] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // 1. Fetch Doctors
  useEffect(() => {
    const fetchDocs = async () => {
      setLoadingDoctors(true);
      try {
        let url = `/api/doctors?search=${encodeURIComponent(searchQuery)}`;
        if (selectedSpecialty) url += `&specialization=${encodeURIComponent(selectedSpecialty)}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          setDoctors(data.doctors || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingDoctors(false);
      }
    };

    fetchDocs();
  }, [searchQuery, selectedSpecialty]);

  // 2. Fetch Slots when Doctor or Date changes
  useEffect(() => {
    if (!selectedDoctor) return;
    const fetchSlots = async () => {
      setLoadingSlots(true);
      setErrorMessage('');
      try {
        const res = await fetch(`/api/slots?doctorId=${selectedDoctor.id}&date=${selectedDate}`);
        if (res.ok) {
          const data = await res.json();
          setSlots(data.slots || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingSlots(false);
      }
    };

    fetchSlots();
  }, [selectedDoctor, selectedDate]);

  // Handle Slot Hold (10-minute lease)
  const handleSelectAndHoldSlot = async (slot: any) => {
    if (slot.status === 'BOOKED' || slot.status === 'BLOCKED') return;

    setErrorMessage('');
    try {
      const res = await fetch('/api/slots/hold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slotId: slot.id }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Could not hold slot. Please pick another.');
        return;
      }

      setHeldSlot(slot);
      setHoldTimerSeconds(600);
      setCurrentStep(3); // Proceed to Symptom Intake
    } catch (e: any) {
      setErrorMessage(e.message || 'Error acquiring slot hold.');
    }
  };

  // Run AI Pre-Visit Triage Preview
  const handleProceedToTriagePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptoms.chiefComplaint) {
      setErrorMessage('Please describe your chief symptom/complaint.');
      return;
    }

    setAnalyzingTriage(true);
    setErrorMessage('');
    try {
      const res = await fetch('/api/llm/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(symptoms),
      });

      const data = await res.json();
      if (res.ok && data.triage) {
        setTriageAnalysis(data.triage);
        setCurrentStep(4); // Move to review
      } else {
        throw new Error('Failed to generate triage analysis.');
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setAnalyzingTriage(false);
    }
  };

  // Final Confirm Booking
  const handleConfirmFinalBooking = async () => {
    if (!heldSlot) return;
    setBookingLoading(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slotId: heldSlot.id,
          symptoms,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to complete booking.');
      }

      setConfirmedBooking(data.appointment);
      setCurrentStep(5);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  const specialties = [
    'Cardiology',
    'Dermatology',
    'Neurology',
    'General Medicine',
    'Orthopedics',
  ];

  // Group slots
  const morningSlots = slots.filter((s) => s.startTime < '12:00');
  const afternoonSlots = slots.filter((s) => s.startTime >= '12:00' && s.startTime < '16:00');
  const eveningSlots = slots.filter((s) => s.startTime >= '16:00');

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Wizard Step Progress Bar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            {currentStep}
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {currentStep === 1 && 'Step 1: Choose Specialized Doctor'}
              {currentStep === 2 && 'Step 2: Select Date & Time Slot'}
              {currentStep === 3 && 'Step 3: Pre-Visit Symptom Questionnaire'}
              {currentStep === 4 && 'Step 4: Review AI Clinical Triage'}
              {currentStep === 5 && 'Appointment Confirmed!'}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {currentStep < 5 ? `Step ${currentStep} of 4 &bull; Seamless Healthcare Scheduling` : 'Synced with Calendar & Notification Sent'}
            </p>
          </div>
        </div>

        {heldSlot && currentStep >= 2 && currentStep < 5 && (
          <CountdownTimer
            initialSeconds={holdTimerSeconds}
            onExpire={() => {
              setErrorMessage('Your 10-minute slot hold has expired. Please select a slot again.');
              setCurrentStep(2);
              setHeldSlot(null);
            }}
          />
        )}
      </div>

      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-center gap-2 animate-fade-in">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* STEP 1: SELECT DOCTOR */}
      {currentStep === 1 && (
        <div className="space-y-6 animate-fade-in">
          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search doctors by name, specialty, or condition..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition shadow-sm"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
              <button
                onClick={() => setSelectedSpecialty('')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  selectedSpecialty === ''
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                All Specialties
              </button>
              {specialties.map((spec) => (
                <button
                  key={spec}
                  onClick={() => setSelectedSpecialty(spec)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    selectedSpecialty === spec
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {spec}
                </button>
              ))}
            </div>
          </div>

          {/* Doctor Cards */}
          {loadingDoctors ? (
            <div className="bg-white rounded-3xl p-12 text-center text-slate-400 text-sm animate-pulse">
              Loading doctors...
            </div>
          ) : doctors.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
              <p className="text-sm font-semibold text-slate-600">No doctors matched your search filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {doctors.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => {
                    setSelectedDoctor(doc);
                    setCurrentStep(2);
                  }}
                  className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:border-teal-500 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group space-y-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-lg group-hover:scale-105 transition-transform shadow-inner">
                      <Stethoscope className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-700 transition">
                        {doc.name}
                      </h3>
                      <div className="inline-block px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[11px] font-semibold border border-teal-200">
                        {doc.doctorProfile?.specialization}
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed pt-1 line-clamp-2">
                        {doc.doctorProfile?.bio}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-2xl text-[11px] text-center border border-slate-100">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Experience</span>
                      <strong className="text-slate-800 font-semibold">{doc.doctorProfile?.experienceYears} Yrs</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Fee</span>
                      <strong className="text-slate-800 font-semibold">${doc.doctorProfile?.consultationFee}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Duration</span>
                      <strong className="text-slate-800 font-semibold">{doc.doctorProfile?.slotDurationMinutes} min</strong>
                    </div>
                  </div>

                  <button className="w-full py-2.5 bg-slate-100 group-hover:bg-teal-600 group-hover:text-white text-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5">
                    <span>Select Doctor & View Slots</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STEP 2: SELECT SLOT WITH 10-MIN HOLD */}
      {currentStep === 2 && selectedDoctor && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCurrentStep(1)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h3 className="text-base font-bold text-slate-900">{selectedDoctor.name}</h3>
                <p className="text-xs text-slate-500">{selectedDoctor.doctorProfile?.specialization}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600 uppercase">Consultation Date:</label>
              <input
                type="date"
                min={todayStr}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
          </div>

          {/* Slot Grid */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-bold text-slate-900">Available Appointment Slots</h3>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium">
                <span className="flex items-center gap-1 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span> Available
                </span>
                <span className="flex items-center gap-1 text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Held (10m Lease)
                </span>
                <span className="flex items-center gap-1 text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span> Booked
                </span>
              </div>
            </div>

            {loadingSlots ? (
              <div className="py-12 text-center text-slate-400 text-sm animate-pulse">
                Fetching real-time slot availability...
              </div>
            ) : slots.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">
                No slots configured for this date. Please choose another date.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Morning */}
                {morningSlots.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Morning Slots</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {morningSlots.map((s) => renderSlotButton(s))}
                    </div>
                  </div>
                )}

                {/* Afternoon */}
                {afternoonSlots.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Afternoon Slots</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {afternoonSlots.map((s) => renderSlotButton(s))}
                    </div>
                  </div>
                )}

                {/* Evening */}
                {eveningSlots.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Evening Slots</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {eveningSlots.map((s) => renderSlotButton(s))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: SYMPTOM QUESTIONNAIRE */}
      {currentStep === 3 && heldSlot && (
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6 animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCurrentStep(2)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Pre-Visit Symptom Questionnaire</h3>
                <p className="text-xs text-slate-500">
                  Sharing detailed symptoms generates an AI clinical summary for Dr. {selectedDoctor?.name}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-teal-700">{heldSlot.date}</div>
              <div className="text-xs text-slate-500 font-mono">{heldSlot.startTime} - {heldSlot.endTime}</div>
            </div>
          </div>

          <form onSubmit={handleProceedToTriagePreview} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Chief Complaint / Primary Reason for Visit *
              </label>
              <textarea
                required
                rows={3}
                value={symptoms.chiefComplaint}
                onChange={(e) => setSymptoms({ ...symptoms, chiefComplaint: e.target.value })}
                placeholder="e.g. Sharp chest discomfort radiating to left arm when walking up stairs for 3 days."
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Symptom Duration
                </label>
                <input
                  type="text"
                  value={symptoms.duration}
                  onChange={(e) => setSymptoms({ ...symptoms, duration: e.target.value })}
                  placeholder="e.g. 3 days, 2 weeks, ongoing"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex justify-between">
                  <span>Pain Severity Scale</span>
                  <strong className="text-teal-700 font-mono">{symptoms.painScale}/10</strong>
                </label>
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={symptoms.painScale}
                  onChange={(e) => setSymptoms({ ...symptoms, painScale: Number(e.target.value) })}
                  className="w-full accent-teal-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium mt-1">
                  <span>0 (None)</span>
                  <span>5 (Moderate)</span>
                  <span>10 (Severe)</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Accompanying Symptoms
              </label>
              <input
                type="text"
                value={symptoms.symptomsList}
                onChange={(e) => setSymptoms({ ...symptoms, symptomsList: e.target.value })}
                placeholder="e.g. Dizziness, sweating, shortness of breath, mild fever"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Known Drug Allergies
                </label>
                <input
                  type="text"
                  value={symptoms.allergies}
                  onChange={(e) => setSymptoms({ ...symptoms, allergies: e.target.value })}
                  placeholder="e.g. Penicillin, Sulfa drugs (or None)"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Current Medications
                </label>
                <input
                  type="text"
                  value={symptoms.currentMedications}
                  onChange={(e) => setSymptoms({ ...symptoms, currentMedications: e.target.value })}
                  placeholder="e.g. Lisinopril 10mg, Metformin 500mg"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
                />
              </div>
            </div>

            <div className="pt-4 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Back to Slots
              </button>
              <button
                type="submit"
                disabled={analyzingTriage}
                className="px-6 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-teal-500/20 transition flex items-center gap-2"
              >
                {analyzingTriage ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin text-teal-200" />
                    <span>Analyzing with Gemini AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-teal-200" />
                    <span>Analyze Symptoms & Preview Triage &rarr;</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* STEP 4: AI TRIAGE PREVIEW & CONFIRMATION */}
      {currentStep === 4 && triageAnalysis && heldSlot && (
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6 animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCurrentStep(3)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h3 className="text-lg font-bold text-slate-900">AI Pre-Visit Triage Analysis</h3>
                <p className="text-xs text-slate-500">
                  This summary will be securely attached to your medical chart for Dr. {selectedDoctor?.name}
                </p>
              </div>
            </div>
            <UrgencyBadge level={triageAnalysis.urgencyLevel} size="lg" />
          </div>

          {/* AI Triage Card */}
          <div className="bg-teal-50/60 rounded-3xl p-6 border border-teal-200/80 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                Clinical Chief Complaint Summary
              </h4>
              <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                {triageAnalysis.chiefComplaintSummary}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                Triage Rationale
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {triageAnalysis.triageRationale}
              </p>
            </div>

            {/* Suggested Doctor Exploration Questions */}
            {triageAnalysis.suggestedDoctorQuestions?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-2">
                  Key Questions Formulated for Attending Physician
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {triageAnalysis.suggestedDoctorQuestions.map((q: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2 bg-white p-2 rounded-xl border border-teal-100">
                      <span className="font-bold text-teal-600 font-mono">Q{idx + 1}:</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Appointment Recap */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Doctor</span>
              <strong className="text-slate-800">{selectedDoctor?.name}</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Date</span>
              <strong className="text-slate-800">{heldSlot.date}</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Time Window</span>
              <strong className="text-slate-800">{heldSlot.startTime} - {heldSlot.endTime}</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Consultation Fee</span>
              <strong className="text-slate-800">${selectedDoctor?.doctorProfile?.consultationFee}</strong>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              onClick={() => setCurrentStep(3)}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Edit Symptoms
            </button>
            <button
              onClick={handleConfirmFinalBooking}
              disabled={bookingLoading}
              className="px-8 py-3.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-2xl text-sm font-bold shadow-lg shadow-teal-500/25 transition flex items-center gap-2"
            >
              {bookingLoading ? 'Securing Slot & Syncing Calendar...' : 'Confirm & Finalize Booking'}
              <CheckCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: BOOKING CONFIRMED SCREEN */}
      {currentStep === 5 && confirmedBooking && (
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xl text-center space-y-6 animate-fade-in">
          <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl font-extrabold text-slate-900">Appointment Successfully Confirmed!</h2>
            <p className="text-xs text-slate-500">
              Confirmation #: <strong className="font-mono text-slate-700">{confirmedBooking.appointmentNumber}</strong>
            </p>
          </div>

          <div className="max-w-md mx-auto bg-slate-50 rounded-2xl p-5 border border-slate-200 text-left text-xs space-y-2">
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">Physician:</span>
              <strong className="text-slate-900">{selectedDoctor?.name}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">Date & Time:</span>
              <strong className="text-slate-900">{confirmedBooking.date} at {confirmedBooking.startTime}</strong>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Triage Urgency:</span>
              <UrgencyBadge level={triageAnalysis?.urgencyLevel || 'LOW'} size="sm" />
            </div>
          </div>

          {/* Calendar Sync Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {confirmedBooking.googleCalendarUrl && (
              <a
                href={confirmedBooking.googleCalendarUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
              >
                <CalendarIcon className="w-4 h-4" />
                <span>Add to Google Calendar</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <button
              onClick={() => router.push('/patient')}
              className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
            >
              Return to Patient Portal
            </button>
          </div>
        </div>
      )}
    </div>
  );

  function renderSlotButton(s: any) {
    const isAvailable = s.status === 'AVAILABLE';
    const isHeld = s.status === 'HELD';
    const isBooked = s.status === 'BOOKED' || s.status === 'BLOCKED';

    return (
      <button
        key={s.id}
        disabled={!isAvailable}
        onClick={() => handleSelectAndHoldSlot(s)}
        className={`p-3 rounded-2xl border text-xs font-bold transition-all flex flex-col items-center justify-center gap-1 ${
          isAvailable
            ? 'bg-white border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 text-slate-900 shadow-sm cursor-pointer hover:scale-105'
            : isHeld
            ? 'bg-amber-50 border-amber-200 text-amber-800 opacity-80 cursor-not-allowed'
            : 'bg-slate-100 border-slate-200 text-slate-400 opacity-60 cursor-not-allowed'
        }`}
      >
        <span className="font-mono text-sm">{s.startTime}</span>
        <span className="text-[10px] font-medium text-slate-400">
          {isAvailable ? 'Claim Slot' : isHeld ? 'On Hold (10m)' : 'Unavailable'}
        </span>
      </button>
    );
  }
}

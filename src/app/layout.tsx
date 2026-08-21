import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/shared/Navbar';

export const metadata: Metadata = {
  title: 'ClinicFlow | AI Healthcare Appointment & Follow-up Manager',
  description: 'Enterprise healthcare scheduling platform with AI symptom triage, post-visit care plans, concurrency slot locking, doctor leave conflict resolution, and Google Calendar sync.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>&copy; 2026 ClinicFlow Healthcare Platform. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <span>Concurrency Safe</span>
              <span>&bull;</span>
              <span>AI Triage Ready</span>
              <span>&bull;</span>
              <span>Google Calendar Sync</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

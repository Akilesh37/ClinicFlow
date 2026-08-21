'use client';

import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

interface CountdownTimerProps {
  initialSeconds: number;
  onExpire?: () => void;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({ initialSeconds, onExpire }) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    setSecondsLeft(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      if (onExpire) onExpire();
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (onExpire) onExpire();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft, onExpire]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const isUrgent = secondsLeft < 120; // Under 2 minutes

  if (secondsLeft <= 0) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full border border-red-200">
        <AlertTriangle className="w-3.5 h-3.5" />
        Hold Expired
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
        isUrgent
          ? 'bg-red-50 text-red-700 border-red-300 animate-pulse'
          : 'bg-teal-50 text-teal-800 border-teal-200 shadow-sm'
      }`}
    >
      <Clock className={`w-3.5 h-3.5 ${isUrgent ? 'text-red-600' : 'text-teal-600'}`} />
      <span>
        Slot held for:{' '}
        <strong className="font-mono text-sm">
          {mins.toString().padStart(2, '0')}:{secs.toString().padStart(2, '0')}
        </strong>
      </span>
    </div>
  );
};

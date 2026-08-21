import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Flame } from 'lucide-react';

interface UrgencyBadgeProps {
  level: string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const UrgencyBadge: React.FC<UrgencyBadgeProps> = ({ level = 'LOW', size = 'md', showIcon = true }) => {
  const normLevel = level.toUpperCase();

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs font-semibold px-2.5 py-1',
    lg: 'text-sm font-bold px-3 py-1.5',
  }[size];

  if (normLevel === 'EMERGENCY') {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full badge-emergency animate-pulse ${sizeClasses}`}>
        {showIcon && <Flame className="w-3.5 h-3.5 text-red-600" />}
        EMERGENCY
      </span>
    );
  }

  if (normLevel === 'HIGH') {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full badge-high ${sizeClasses}`}>
        {showIcon && <AlertCircle className="w-3.5 h-3.5 text-red-600" />}
        HIGH URGENCY
      </span>
    );
  }

  if (normLevel === 'MEDIUM') {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full badge-medium ${sizeClasses}`}>
        {showIcon && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
        MEDIUM
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full badge-low ${sizeClasses}`}>
      {showIcon && <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />}
      ROUTINE / LOW
    </span>
  );
};

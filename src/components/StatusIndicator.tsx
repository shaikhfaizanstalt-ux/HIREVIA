import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';

interface StatusIndicatorProps {
  status: string;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status }) => {
  const normalized = status.toLowerCase();

  let color = 'var(--text-secondary)';
  let Icon = Clock;

  if (
    normalized === 'selected' ||
    normalized === 'accepted' ||
    normalized === 'placed' ||
    normalized === 'approved' ||
    normalized === 'active' ||
    normalized === 'verified' ||
    normalized === 'resolved' ||
    normalized === 'completed' ||
    normalized === 'eligible'
  ) {
    color = 'var(--status-success)';
    Icon = CheckCircle2;
  } else if (normalized === 'shortlisted') {
    color = 'var(--accent-primary)';
    Icon = Sparkles;
  } else if (normalized === 'interview scheduled' || normalized === 'interviewing') {
    color = 'var(--accent-secondary)';
    Icon = CalendarClock;
  } else if (normalized === 'under review') {
    color = 'var(--status-info)';
    Icon = Eye;
  } else if (
    normalized === 'pending' ||
    normalized === 'upcoming' ||
    normalized === 'preparing' ||
    normalized === 'open'
  ) {
    color = 'var(--status-warning)';
    Icon = Clock;
  } else if (
    normalized === 'rejected' ||
    normalized === 'suspended' ||
    normalized === 'expired' ||
    normalized === 'not eligible'
  ) {
    color = 'var(--status-danger)';
    Icon = XCircle;
  } else if (normalized === 'dismissed') {
    color = 'var(--text-secondary)';
    Icon = AlertTriangle;
  } else if (normalized === 'applied') {
    color = 'var(--text-primary)';
    Icon = ShieldCheck;
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
      style={{ color }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};

import React from 'react';

interface StatusBadgeProps {
  status: 'pending' | 'approved' | 'rejected' | 'fraud_detected' | string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  let bgClass = 'bg-gray-100 text-gray-800 border-gray-200';
  let label = status.toUpperCase();

  switch (status) {
    case 'pending':
      bgClass = 'bg-yellow-500/10 text-yellow-500 border-yellow-500/25';
      label = 'Pending Review';
      break;
    case 'approved':
      bgClass = 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25';
      label = 'Approved';
      break;
    case 'rejected':
      bgClass = 'bg-rose-500/10 text-rose-500 border-rose-500/25';
      label = 'Rejected';
      break;
    case 'fraud_detected':
      bgClass = 'bg-red-500/15 text-red-500 border-red-500/30 font-semibold animate-pulse';
      label = 'Fraud Detected';
      break;
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${bgClass}`}>
      {label}
    </span>
  );
};
export default StatusBadge;

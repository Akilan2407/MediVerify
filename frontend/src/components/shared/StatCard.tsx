import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  glowColor?: 'blue' | 'green' | 'red' | 'yellow' | 'none';
}

export const StatCard: React.FC<StatCardProps> = ({ 
  title, 
  value, 
  icon, 
  trend,
  glowColor = 'none' 
}) => {
  let glowClass = 'border-white/5';
  if (glowColor === 'blue') glowClass = 'border-blue-500/20 shadow-blue-500/5 shadow-lg';
  if (glowColor === 'green') glowClass = 'border-emerald-500/20 shadow-emerald-500/5 shadow-lg';
  if (glowColor === 'red') glowClass = 'border-red-500/20 shadow-red-500/5 shadow-lg';
  if (glowColor === 'yellow') glowClass = 'border-yellow-500/20 shadow-yellow-500/5 shadow-lg';

  return (
    <div className={`bg-gray-900/50 backdrop-blur-md border rounded-xl p-5 hover:border-white/10 transition-all duration-300 ${glowClass}`}>
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{title}</span>
          <span className="text-2xl font-bold font-mono tracking-tight text-white mt-1">{value}</span>
        </div>
        <div className="p-2.5 bg-white/5 rounded-lg border border-white/5 text-gray-300">
          {icon}
        </div>
      </div>
      {trend && (
        <div className="mt-3.5 flex items-center gap-1.5 text-xs">
          <span className={`font-semibold ${trend.isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
            {trend.value}
          </span>
          <span className="text-gray-500">vs last month</span>
        </div>
      )}
    </div>
  );
};
export default StatCard;

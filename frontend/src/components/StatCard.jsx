import React from 'react';

export default function StatCard({ icon: Icon, label, value, color = 'blue', subtitle }) {
  const colorMap = {
    blue:   { bg: 'bg-blue-50',    icon: 'text-blue-600',   border: 'border-blue-100' },
    red:    { bg: 'bg-red-50',     icon: 'text-red-600',    border: 'border-red-100'  },
    amber:  { bg: 'bg-amber-50',   icon: 'text-amber-600',  border: 'border-amber-100'},
    green:  { bg: 'bg-green-50',   icon: 'text-green-600',  border: 'border-green-100'},
    purple: { bg: 'bg-purple-50',  icon: 'text-purple-600', border: 'border-purple-100'},
  };
  const c = colorMap[color] || colorMap.blue;

  return (
    <div className={`bg-white rounded-2xl border ${c.border} p-5 flex items-start gap-4 shadow-sm hover:shadow-md transition-shadow`}>
      <div className={`${c.bg} ${c.icon} p-3 rounded-xl shrink-0`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        <p className="text-sm font-medium text-slate-600 mt-0.5">{label}</p>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}

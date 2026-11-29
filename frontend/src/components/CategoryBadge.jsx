import React from 'react';

const CATEGORY_COLORS = {
  Academic:       'bg-blue-100 text-blue-700',
  Administrative: 'bg-purple-100 text-purple-700',
  Event:          'bg-pink-100 text-pink-700',
  Financial:      'bg-emerald-100 text-emerald-700',
  Social:         'bg-orange-100 text-orange-700',
  Other:          'bg-slate-100 text-slate-600',
};

export default function CategoryBadge({ category }) {
  const cls = CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {category}
    </span>
  );
}

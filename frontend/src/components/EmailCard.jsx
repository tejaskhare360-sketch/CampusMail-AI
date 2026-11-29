import React, { useState } from 'react';
import { ChevronDown, ChevronUp, CheckCircle2, Clock, AlertCircle, Zap } from 'lucide-react';
import PriorityBadge from './PriorityBadge.jsx';
import CategoryBadge from './CategoryBadge.jsx';

function formatSender(from) {
  // "John Doe <john@example.com>" → "John Doe"
  const match = from.match(/^"?([^"<]+)"?\s*</);
  return match ? match[1].trim() : from.split('@')[0];
}

function formatDate(receivedAt) {
  if (!receivedAt) return '';
  const d = new Date(receivedAt);
  const now = new Date();
  const diffMs = now - d;
  const diffH = diffMs / 1000 / 3600;

  if (diffH < 1)   return `${Math.round(diffH * 60)}m ago`;
  if (diffH < 24)  return `${Math.round(diffH)}h ago`;
  if (diffH < 168) return `${Math.round(diffH / 24)}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function EmailCard({ email, index }) {
  const [expanded, setExpanded] = useState(false);
  const { analysis } = email;

  const isHigh = analysis?.priority === 'High';

  return (
    <div
      className={`bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden animate-fade-in ${
        isHigh ? 'border-red-200' : 'border-slate-100'
      }`}
      style={{ animationDelay: `${index * 40}ms` }}
    >
      {/* ── Header ─────────────────────────────────────────────── */}
      <div
        className="p-5 cursor-pointer select-none"
        onClick={() => setExpanded((x) => !x)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* Subject + badges */}
            <div className="flex flex-wrap items-center gap-2 mb-1">
              {analysis?.actionRequired && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                  <Zap size={10} />
                  Action needed
                </span>
              )}
              <PriorityBadge priority={analysis?.priority || 'Low'} />
              <CategoryBadge category={analysis?.category || 'Other'} />
            </div>

            <h3 className="font-semibold text-slate-900 text-sm leading-snug line-clamp-2">
              {email.subject}
            </h3>

            <div className="flex items-center gap-3 mt-1.5">
              <span className="text-xs text-slate-500 truncate">
                {formatSender(email.from)}
              </span>
              <span className="text-slate-200 select-none">•</span>
              <span className="text-xs text-slate-400 shrink-0">
                {formatDate(email.receivedAt)}
              </span>
            </div>
          </div>

          <button
            className="shrink-0 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-50 transition-colors mt-0.5"
            aria-label={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>

        {/* Summary (always visible) */}
        {analysis?.summary && (
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            {analysis.summary}
          </p>
        )}
      </div>

      {/* ── Expanded details ────────────────────────────────────── */}
      {expanded && (
        <div className="border-t border-slate-50 px-5 pb-5 pt-4 space-y-4 animate-fade-in">
          {/* Tasks */}
          {analysis?.tasks?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <CheckCircle2 size={12} />
                Tasks
              </p>
              <ul className="space-y-1.5">
                {analysis.tasks.map((task, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="mt-0.5 w-4 h-4 rounded-full border-2 border-blue-400 flex-shrink-0" />
                    {task}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Deadlines */}
          {analysis?.deadlines?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Clock size={12} />
                Deadlines
              </p>
              <ul className="space-y-1.5">
                {analysis.deadlines.map((dl, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    {dl}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Raw snippet */}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
              Email snippet
            </p>
            <p className="text-xs text-slate-500 leading-relaxed bg-slate-50 rounded-lg p-3">
              {email.snippet || '—'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

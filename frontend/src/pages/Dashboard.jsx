import React, { useState } from 'react';
import {
  Mail, CheckCircle2, Clock, AlertTriangle,
  ListChecks, Filter, Search, Inbox
} from 'lucide-react';
import StatCard   from '../components/StatCard.jsx';
import EmailCard  from '../components/EmailCard.jsx';
import Header     from '../components/Header.jsx';

const FILTERS = ['All', 'High', 'Medium', 'Low', 'Action Required'];

export default function Dashboard({
  profile, emails, stats, syncing, syncError,
  onSync, onLogout,
}) {
  const [filter, setFilter]   = useState('All');
  const [search, setSearch]   = useState('');

  // ── Filtered email list ───────────────────────────────────────
  const filtered = emails.filter((e) => {
    if (filter === 'Action Required' && !e.analysis?.actionRequired) return false;
    if (['High', 'Medium', 'Low'].includes(filter) && e.analysis?.priority !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        e.subject?.toLowerCase().includes(q) ||
        e.from?.toLowerCase().includes(q) ||
        e.analysis?.summary?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ── All tasks from all emails ─────────────────────────────────
  const allTasks = emails.flatMap((e) =>
    (e.analysis?.tasks || []).map((task) => ({
      task,
      subject:  e.subject,
      priority: e.analysis?.priority,
    }))
  );

  // ── All deadlines ─────────────────────────────────────────────
  const allDeadlines = emails.flatMap((e) =>
    (e.analysis?.deadlines || []).map((dl) => ({
      deadline: dl,
      subject:  e.subject,
      priority: e.analysis?.priority,
    }))
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        profile={profile}
        stats={stats}
        syncing={syncing}
        onSync={onSync}
        onLogout={onLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Error banner */}
        {syncError && (
          <div className="mb-6 bg-red-50 border border-red-100 text-red-700 text-sm rounded-2xl px-5 py-4 flex items-start gap-3">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>{syncError}</span>
          </div>
        )}

        {/* ── Stats row ───────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={Mail}        label="Emails Analysed"   value={stats?.totalAnalyzed ?? 0}          color="blue" />
          <StatCard icon={ListChecks}  label="Pending Tasks"     value={stats?.pendingTasksCount ?? 0}      color="purple" />
          <StatCard icon={Clock}       label="Deadlines Found"   value={stats?.upcomingDeadlinesCount ?? 0} color="amber" />
          <StatCard icon={AlertTriangle} label="High Priority"   value={stats?.highPriorityCount ?? 0}      color="red" />
        </div>

        {/* ── Two-column layout ───────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Left — Emails list (2/3 width) */}
          <div className="xl:col-span-2 space-y-4">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Search */}
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search emails…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Filter pills */}
              <div className="flex gap-1.5 flex-wrap">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`text-xs px-3 py-2 rounded-xl font-medium transition-colors whitespace-nowrap ${
                      filter === f
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Email list */}
            {filtered.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
                <Inbox size={40} className="mx-auto text-slate-200 mb-3" />
                <p className="text-slate-500 font-medium">
                  {emails.length === 0
                    ? 'No emails synced yet. Click "Sync" to start.'
                    : 'No emails match your filter.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((email, i) => (
                  <EmailCard key={email.id} email={email} index={i} />
                ))}
              </div>
            )}
          </div>

          {/* Right — Tasks & Deadlines sidebar (1/3 width) */}
          <div className="space-y-6">
            {/* Tasks */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 size={16} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900 text-sm">All Tasks</h2>
                <span className="ml-auto text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  {allTasks.length}
                </span>
              </div>

              {allTasks.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">No tasks extracted yet.</p>
              ) : (
                <ul className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin pr-1">
                  {allTasks.map(({ task, subject, priority }, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <div className={`mt-1 w-3.5 h-3.5 rounded-full border-2 shrink-0 ${
                        priority === 'High' ? 'border-red-400' :
                        priority === 'Medium' ? 'border-amber-400' : 'border-green-400'
                      }`} />
                      <div className="min-w-0">
                        <p className="text-sm text-slate-700 leading-snug">{task}</p>
                        <p className="text-xs text-slate-400 truncate mt-0.5">{subject}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Deadlines */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <Clock size={16} className="text-amber-600" />
                <h2 className="font-semibold text-slate-900 text-sm">Upcoming Deadlines</h2>
                <span className="ml-auto text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                  {allDeadlines.length}
                </span>
              </div>

              {allDeadlines.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">No deadlines detected.</p>
              ) : (
                <ul className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin pr-1">
                  {allDeadlines.map(({ deadline, subject }, i) => (
                    <li key={i} className="bg-amber-50 rounded-xl px-3 py-2.5">
                      <p className="text-sm text-amber-800 font-medium leading-snug">{deadline}</p>
                      <p className="text-xs text-amber-500 truncate mt-0.5">{subject}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Polling status */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-2.5 h-2.5 rounded-full ${stats?.pollingActive ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
                <h2 className="font-semibold text-slate-900 text-sm">Monitoring Status</h2>
              </div>
              <div className="space-y-2 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>Status</span>
                  <span className={`font-medium ${stats?.pollingActive ? 'text-green-600' : 'text-slate-400'}`}>
                    {stats?.pollingActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Interval</span>
                  <span className="font-medium text-slate-700">30 seconds</span>
                </div>
                <div className="flex justify-between">
                  <span>Last sync</span>
                  <span className="font-medium text-slate-700">
                    {stats?.lastSyncAt
                      ? new Date(stats.lastSyncAt).toLocaleTimeString()
                      : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Total analysed</span>
                  <span className="font-medium text-slate-700">{stats?.totalAnalyzed ?? 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

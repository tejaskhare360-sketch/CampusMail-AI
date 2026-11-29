import React from 'react';
import { Wifi, WifiOff, RefreshCw, LogOut, Mail } from 'lucide-react';

function formatTime(ts) {
  if (!ts) return 'Never';
  return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function Header({ profile, stats, syncing, onSync, onLogout }) {
  return (
    <header className="bg-white border-b border-slate-100 sticky top-0 z-30 shadow-sm">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 text-white p-1.5 rounded-xl">
            <Mail size={20} />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 leading-none text-lg">CampusMail AI</h1>
            <p className="text-xs text-slate-400 leading-none mt-0.5">Powered by Gemini</p>
          </div>
        </div>

        {/* Status pill */}
        <div className="hidden sm:flex items-center gap-4">
          {/* Connection status */}
          <div className="flex items-center gap-1.5 text-xs">
            {stats?.pollingActive ? (
              <>
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-green-600 font-medium">Live monitoring</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-slate-300" />
                <span className="text-slate-400">Disconnected</span>
              </>
            )}
          </div>

          {/* Last sync */}
          {stats?.lastSyncAt && (
            <span className="text-xs text-slate-400">
              Last sync: {formatTime(stats.lastSyncAt)}
            </span>
          )}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          {/* Sync button */}
          <button
            onClick={onSync}
            disabled={syncing}
            className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-xl transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">{syncing ? 'Syncing…' : 'Sync'}</span>
          </button>

          {/* User avatar + name */}
          {profile && (
            <div className="flex items-center gap-2">
              {profile.picture ? (
                <img
                  src={profile.picture}
                  alt={profile.name}
                  className="w-8 h-8 rounded-full border-2 border-slate-100"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-semibold">
                  {profile.name?.[0] || '?'}
                </div>
              )}
              <span className="hidden md:block text-sm font-medium text-slate-700 max-w-[160px] truncate">
                {profile.name}
              </span>
            </div>
          )}

          {/* Logout */}
          <button
            onClick={onLogout}
            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
            title="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}

import React from 'react';
import { Mail, Shield, Zap, Brain } from 'lucide-react';
import { authApi } from '../services/api.js';

const FEATURES = [
  { icon: Brain,  text: 'AI-powered email summaries via Gemini' },
  { icon: Zap,    text: 'Automatic task & deadline extraction' },
  { icon: Shield, text: 'Read-only Gmail access — we never send emails' },
  { icon: Mail,   text: 'Real-time monitoring, every 30 seconds' },
];

export default function LoginPage({ error }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8">
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="bg-blue-600 p-4 rounded-2xl shadow-lg shadow-blue-200 mb-4">
              <Mail size={36} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">CampusMail AI</h1>
            <p className="text-slate-500 text-sm mt-1 text-center">
              Your AI-powered college email assistant
            </p>
          </div>

          {/* Error banner */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl px-4 py-3">
              ⚠️ {decodeURIComponent(error).replace(/_/g, ' ')}. Please try again.
            </div>
          )}

          {/* Features list */}
          <ul className="space-y-3 mb-8">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-slate-600">
                <div className="bg-blue-50 p-1.5 rounded-lg shrink-0">
                  <Icon size={14} className="text-blue-600" />
                </div>
                {text}
              </li>
            ))}
          </ul>

          {/* CTA */}
          <button
            onClick={authApi.loginWithGoogle}
            className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 px-6 rounded-2xl transition-all duration-150 shadow-lg shadow-blue-200 hover:shadow-blue-300 hover:-translate-y-0.5 active:translate-y-0"
          >
            {/* Google "G" logo */}
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
              <path fill="#fff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="rgba(255,255,255,0.8)" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="rgba(255,255,255,0.6)" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="rgba(255,255,255,0.9)" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <p className="text-center text-xs text-slate-400 mt-4 leading-relaxed">
            By continuing, you agree to grant <strong>read-only</strong> access to your Gmail.
            <br />Your credentials are never stored permanently.
          </p>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          CampusMail AI — Powered by Gemini 2.0 Flash
        </p>
      </div>
    </div>
  );
}

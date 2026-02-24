import React from 'react';
import { useAuth } from '../hooks/useAuth';

export function AuthBanner() {
  const { user, enableDemoMode } = useAuth();

  if (user) return null;

  return (
    <div className="bg-amber-500/90 text-slate-900 px-4 py-2 flex flex-wrap items-center justify-center gap-2 text-sm font-medium shadow-md">
      <span>Can&apos;t connect to the auth server?</span>
      <button
        type="button"
        onClick={enableDemoMode}
        className="underline font-semibold hover:no-underline focus:outline-none focus:ring-2 focus:ring-slate-700 rounded px-1"
      >
        Use app without account →
      </button>
    </div>
  );
}

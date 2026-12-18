'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import type { DemoBadgeTone, DemoStatusInfo } from '@/app/api/demo-status/route';

const LAST_USERNAME_KEY = 'cp_last_username';

function subscribeToStorage(callback: () => void) {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

function getLastUsernameSnapshot(): string {
  try {
    return window.localStorage.getItem(LAST_USERNAME_KEY) ?? '';
  } catch {
    return '';
  }
}

function getServerSnapshot(): string {
  return '';
}

const TONE_CLASSES: Record<DemoBadgeTone, string> = {
  emerald: 'bg-emerald-100 text-emerald-800',
  amber: 'bg-amber-100 text-amber-800',
  sky: 'bg-sky-100 text-sky-800',
  neutral: 'bg-slate-200 text-slate-700',
};

const DEMO_ACCOUNTS = [
  {
    id: 'mgr-01',
    label: 'Priya Nair',
    defaultTag: 'Manager',
    defaultTone: 'sky' as DemoBadgeTone,
    username: 'priya.nair',
  },
  {
    id: 'emp-01',
    label: 'Aarav Mehta',
    defaultTag: 'Improving',
    defaultTone: 'emerald' as DemoBadgeTone,
    username: 'aarav.mehta',
  },
  {
    id: 'emp-02',
    label: 'Rohan Kulkarni',
    defaultTag: 'Declining',
    defaultTone: 'amber' as DemoBadgeTone,
    username: 'rohan.kulkarni',
  },
  {
    id: 'emp-20',
    label: 'Harsh Vardhan',
    defaultTag: 'Empty State',
    defaultTone: 'neutral' as DemoBadgeTone,
    username: 'harsh.vardhan',
  },
] as const;

const FEATURE_HIGHLIGHTS = [
  {
    title: '3-Dimension Monthly Scoring',
    desc: 'Rate Output Quality, Attendance, and Teamwork (1–5) with duplicate-month guards.',
  },
  {
    title: 'Timeline & Trend Analytics',
    desc: 'Chronological feedback cards and multi-line score trajectories via Recharts.',
  },
  {
    title: 'Gemini AI Coaching',
    desc: 'Draft assistance, score-tone consistency checks, and 6-month growth summaries.',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const lastUsername = useSyncExternalStore(
    subscribeToStorage,
    getLastUsernameSnapshot,
    getServerSnapshot
  );
  const [usernameOverride, setUsernameOverride] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoStatuses, setDemoStatuses] = useState<Record<string, DemoStatusInfo>>({});

  useEffect(() => {
    let cancelled = false;
    fetch('/api/demo-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.statuses) {
          setDemoStatuses(data.statuses);
        }
      })
      .catch(() => {
        // Keep safe defaults if offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const effectiveUsername = usernameOverride ?? lastUsername;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: effectiveUsername, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Sign in failed. Please check your credentials.');
        return;
      }

      try {
        window.localStorage.setItem(
          LAST_USERNAME_KEY,
          data.user?.username ?? effectiveUsername.trim().toLowerCase()
        );
      } catch {
        // Ignore storage quota errors
      }

      const destination = data.user?.role === 'manager' ? '/manager' : '/employee';
      router.push(destination);
      router.refresh();
    } catch {
      setError('Network error while signing in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemoAccount(demoUsername: string) {
    setUsernameOverride(demoUsername);
    setPassword('password123');
    setError(null);
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      {/* Left Showcase Panel */}
      <section className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 p-12 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"
        />

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur-md">
            <svg
              className="h-5 w-5 text-sky-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2L4 7v10l8 5 8-5V7l-8-5z" />
              <path d="M12 22V12" />
              <path d="M20 7l-8 5-8-5" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-sky-300">
              Crystal People
            </p>
            <p className="text-sm font-semibold text-white/90">
              Team Pulse &amp; Performance
            </p>
          </div>
        </motion.div>

        <div className="relative z-10 max-w-lg space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="text-3xl font-bold tracking-tight leading-tight text-white">
              Monthly check-ins built for clarity and growth.
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Structured performance tracking for a 20-person operations team—backed by Supabase and Gemini AI coaching.
            </p>
          </motion.div>

          <div className="space-y-3">
            {FEATURE_HIGHLIGHTS.map((item, idx) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.35,
                  delay: 0.16 + idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
              >
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Internal Performance Portal · 2026
        </p>
      </section>

      {/* Right Sign-In Panel */}
      <section className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white/95 p-8 shadow-xl shadow-sky-950/5 backdrop-blur-md"
        >
          {/* Compact mobile brand header */}
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-sky-700 text-white">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2L4 7v10l8 5 8-5V7l-8-5z" />
                <path d="M12 22V12" />
                <path d="M20 7l-8 5-8-5" />
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-sky-700">
                Crystal People
              </p>
              <p className="text-base font-bold text-slate-900">
                Team Pulse &amp; Performance
              </p>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Sign in to your portal
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Enter your team username and password to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="username"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Username
                </label>
                {lastUsername && (
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        window.localStorage.removeItem(LAST_USERNAME_KEY);
                        window.dispatchEvent(new Event('storage'));
                      } catch {
                        // Ignore
                      }
                      setUsernameOverride('');
                    }}
                    className="text-[11px] font-medium text-sky-700 hover:text-sky-900"
                  >
                    Switch account
                  </button>
                )}
              </div>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={effectiveUsername}
                onChange={(e) => setUsernameOverride(e.target.value)}
                placeholder="e.g. priya.nair"
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-600/10"
              />
              {lastUsername && effectiveUsername === lastUsername && (
                <p className="mt-1 text-[11px] text-slate-400">
                  Remembered from your last sign-in.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  ref={passwordInputRef}
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder-slate-400 transition focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-600/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-700"
                >
                  {showPassword ? (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  role="alert"
                  className="overflow-hidden rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.985 }}
              className="mt-2 w-full rounded-xl bg-gradient-to-r from-slate-900 to-sky-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-slate-800 hover:to-sky-700 focus:outline-none focus:ring-4 focus:ring-sky-600/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </motion.button>
          </form>

          {/* Collapsible Demo Credentials Drawer */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setDemoOpen((prev) => !prev)}
              aria-expanded={demoOpen}
              className="flex w-full items-center justify-between text-xs font-semibold text-slate-500 transition hover:text-slate-800"
            >
              <span>Demo Credentials (Quick Fill)</span>
              <motion.svg
                animate={{ rotate: demoOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </motion.svg>
            </button>

            <AnimatePresence>
              {demoOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {DEMO_ACCOUNTS.map((acc) => {
                      const live = acc.id !== 'mgr-01' ? demoStatuses[acc.id] : undefined;
                      const tag = live?.tag ?? acc.defaultTag;
                      const tone = live?.tone ?? acc.defaultTone;
                      return (
                        <motion.button
                          key={acc.username}
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => fillDemoAccount(acc.username)}
                          className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-left transition hover:border-sky-300 hover:bg-sky-50/50"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-xs font-semibold text-slate-900">
                              {acc.label}
                            </span>
                          </div>
                          <span
                            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${TONE_CLASSES[tone]}`}
                          >
                            {tag}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">
                    Click any profile to pre-fill username &amp; password, then click Sign in.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </section>
    </main>
  );
}

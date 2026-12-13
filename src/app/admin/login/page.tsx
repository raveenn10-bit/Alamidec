'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, ShieldCheck } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [email, setEmail] = useState('owner@alamivillas.com');
  const [fullName, setFullName] = useState('Villa Owner');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/auth', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated) {
          router.replace('/admin');
          return;
        }
        setNeedsSetup(Boolean(data.needsSetup));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: needsSetup ? 'setup' : 'login',
          email,
          full_name: fullName,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      router.replace('/admin');
      router.refresh();
    } catch {
      setError('Network error during sign-in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F3EF] flex flex-col justify-center items-center px-4 py-12 text-espresso">
      <div className="w-full max-w-md bg-white border border-stone-200 shadow-sm p-8 sm:p-10 space-y-6">
        <div className="space-y-2 text-center">
          <div className="mx-auto h-11 w-11 rounded-full bg-olive/10 flex items-center justify-center text-olive">
            {needsSetup ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-champagne font-semibold">
            ALAMI VILLAS · MANAGEMENT
          </p>
          <h1 className="font-editorial text-3xl text-espresso">
            {needsSetup ? 'Initialize Owner Account' : 'Admin Sign In'}
          </h1>
          <p className="text-xs text-stone-500">
            {needsSetup
              ? 'Create your secure owner credentials to access the ALAMI Villas management system.'
              : 'Sign in to manage bookings, availability, pricing, and website content.'}
          </p>
        </div>

        {loading ? (
          <p className="text-center text-xs text-stone-400 py-6">Checking session...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {needsSetup && (
              <label className="block text-xs font-medium text-stone-700 space-y-1">
                <span>Full Name</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-stone-300 px-3.5 py-2.5 text-sm focus:border-olive focus:outline-none"
                />
              </label>
            )}

            <label className="block text-xs font-medium text-stone-700 space-y-1">
              <span>Email Address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-stone-300 px-3.5 py-2.5 text-sm focus:border-olive focus:outline-none"
              />
            </label>

            <label className="block text-xs font-medium text-stone-700 space-y-1">
              <span>Password (min. 8 characters)</span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-stone-300 px-3.5 py-2.5 text-sm focus:border-olive focus:outline-none"
              />
            </label>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-olive text-white py-3 text-xs font-semibold uppercase tracking-[0.22em] hover:bg-espresso transition disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : needsSetup
                ? 'Create Owner Account'
                : 'Sign In'}
            </button>
          </form>
        )}

        <div className="border-t border-stone-200 pt-4 text-center">
          <Link href="/" className="text-xs text-stone-500 hover:text-espresso transition">
            ← Return to ALAMI Villas Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}

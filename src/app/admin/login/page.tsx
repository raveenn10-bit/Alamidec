'use client';

import { BrandLockup } from '@/components/public/Brand';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Eye, EyeOff, Lock, User, Loader2, ShieldCheck } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', email: username.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Sign in failed.');
        return;
      }
      router.replace('/admin');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-ivory text-espresso">
      <div className="relative hidden lg:block">
        <Image src="/images/villa/terrace-pool-view.webp" alt="ALAMI Villas pool terrace" fill priority sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/30 to-espresso/10" />
        <div className="absolute bottom-0 left-0 right-0 p-12 text-ivory space-y-3">
          <p className="text-[11px] uppercase tracking-[0.34em] text-champagne">Villa Management</p>
          <h2 className="font-editorial text-5xl leading-tight">Where Love Meets Paradise.</h2>
          <p className="text-sm text-sand/90 max-w-md">Bookings, guests, AI concierge and your website — in one private dashboard.</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm space-y-8">
          <div className="text-center space-y-3">
            <Image src="/images/brand/alami-logo-v2.webp" alt="ALAMI Villas" width={72} height={72} className="mx-auto h-18 w-18 rounded-full" />
            <div>
              <h1><BrandLockup className="text-5xl" /></h1>
              <p className="text-[11px] uppercase tracking-[0.3em] text-espresso/60 mt-4">Admin sign in</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <label className="block space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/70">Username</span>
              <span className="relative block">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-espresso/40" aria-hidden />
                <input
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full border border-sand bg-white pl-10 pr-3 py-3 text-sm outline-none transition focus:border-espresso focus:ring-2 focus:ring-champagne/40"
                  placeholder="Admin"
                />
              </span>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/70">Password</span>
              <span className="relative block">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-espresso/40" aria-hidden />
                <input
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-sand bg-white pl-10 pr-11 py-3 text-sm outline-none transition focus:border-espresso focus:ring-2 focus:ring-champagne/40"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-espresso/50 hover:text-espresso">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
            </label>

            {error && (
              <p role="alert" className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 bg-espresso text-ivory py-3.5 text-[11px] font-semibold uppercase tracking-[0.24em] transition hover:bg-[#5C6B4E] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-espresso/50">
            <ShieldCheck className="h-3.5 w-3.5" /> Secure, encrypted session · staff only
          </p>
        </div>
      </div>
    </main>
  );
}

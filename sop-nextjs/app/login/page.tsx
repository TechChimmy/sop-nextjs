'use client';
import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Loader } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
        return;
      }
      if (data.role === 'admin') router.push('/admin');
      else if (data.role === 'sme') router.push('/sme');
      else if (data.role === 'reviewer') router.push('/reviewer');
      else if (data.role === 'publisher') router.push('/publisher');
      else if (data.role === 'consumer') router.push('/consumer');
      else router.push('/');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary rounded-xl mb-4">
            <BookOpen size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">SOP Platform</h1>
          <p className="text-sm text-gray-500 mt-1">Kaartech Methodology Management</p>
        </div>

        {/* Card */}
        <div className="card p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-5">Sign in to your account</h2>

          {error && (
            <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="form-label">Email address</label>
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@kaartech.com"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full justify-center py-2.5 text-sm mt-2"
            >
              {loading ? <Loader size={15} className="animate-spin" /> : null}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        {/* Role hints */}
        <div className="mt-4 card p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Demo Credentials</p>
          <div className="space-y-2 text-xs text-gray-600">
            <div className="flex justify-between">
              <span className="font-medium">Admin</span>
              <span className="font-mono">admin@example.com / Password123!</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">SME</span>
              <span className="font-mono">sme@example.com / Password123!</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Reviewer</span>
              <span className="font-mono">reviewer@example.com / Password123!</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Publisher</span>
              <span className="font-mono">publisher@example.com / Password123!</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Consumer</span>
              <span className="font-mono">consumer@example.com / Password123!</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

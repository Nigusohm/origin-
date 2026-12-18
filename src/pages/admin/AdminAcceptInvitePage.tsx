import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Shield, ShieldAlert } from 'lucide-react';
import Link from '@/components/shared/Link';

export default function AdminAcceptInvitePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!token || token.length < 10) {
      setError('Invalid or missing invitation token. Please open the link from your invitation email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to activate staff account.');
      }
      setSuccess(true);
      setTimeout(() => navigate('/admin/login'), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to activate staff account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#080A0F] text-[#F4F1EC] flex items-center justify-center px-4 py-16 font-jakarta">
      <div className="max-w-md w-full bg-[#111318] border border-white/10 rounded-3xl p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#06D6A0]/15 border border-[#06D6A0]/30 text-[#06D6A0] mx-auto flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-cormorant font-bold">Activate Staff Account</h1>
          <p className="text-xs text-[#8A9AAF]">Set your admin portal password to accept your invitation.</p>
        </div>

        {success ? (
          <div className="p-5 bg-[#06D6A0]/15 border border-[#06D6A0]/40 rounded-2xl text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#06D6A0] mx-auto" />
            <p className="text-sm font-bold text-[#06D6A0]">Account activated!</p>
            <p className="text-xs text-[#8A9AAF]">Redirecting you to the admin sign-in page…</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {!token && (
              <div className="p-3 bg-[#C84B1A]/15 border border-[#C84B1A]/40 text-[#F4F1EC] rounded-xl flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-[#C84B1A] shrink-0 mt-0.5" />
                <span>No invitation token was found in this link. Please check your invitation email.</span>
              </div>
            )}

            {error && (
              <div className="p-3 bg-[#C84B1A]/20 border border-[#C84B1A] text-[#C84B1A] rounded-xl font-bold">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[#8A9AAF] uppercase font-bold mb-1">Create Password *</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full p-3 bg-[#080A0F] border border-white/10 rounded-xl text-[#F4F1EC] outline-none focus:border-[#06D6A0]"
              />
            </div>

            <div>
              <label className="block text-[#8A9AAF] uppercase font-bold mb-1">Confirm Password *</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full p-3 bg-[#080A0F] border border-white/10 rounded-xl text-[#F4F1EC] outline-none focus:border-[#06D6A0]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="w-full py-3.5 bg-[#06D6A0] text-[#080A0F] rounded-xl font-bold uppercase tracking-wider hover:bg-[#06D6A0]/90 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Activating Account…' : 'Activate Account'}
            </button>
          </form>
        )}

        <div className="text-center text-xs text-[#8A9AAF]">
          <Link href="/admin/login" className="hover:text-[#06D6A0]">
            Already active? Sign in to Admin Portal
          </Link>
        </div>
      </div>
    </main>
  );
}

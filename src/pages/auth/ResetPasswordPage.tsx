import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, Loader2, ShieldAlert } from 'lucide-react';
import Link from '@/components/shared/Link';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const accessToken = useMemo(() => {
    const queryToken = searchParams.get('access_token') || searchParams.get('token');
    if (queryToken) return queryToken;
    if (typeof window !== 'undefined' && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      return hashParams.get('access_token') || '';
    }
    return '';
  }, [searchParams]);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!accessToken) {
      setError('Invalid or missing password reset token. Please request a new reset link.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ newPassword, token: accessToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not reset password.');
      }
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main data-division="corporate" className="min-h-screen bg-[#080A0F] text-[#F4F1EC] flex items-center justify-center px-4 py-16 font-jakarta">
      <div className="max-w-md w-full bg-[#111318] border border-white/10 rounded-3xl p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#C8961E]/15 border border-[#C8961E]/30 text-[#C8961E] mx-auto flex items-center justify-center">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-cormorant font-bold">Set a New Password</h1>
          <p className="text-xs text-[#8A9AAF]">Enter a new password for your Origin &amp; Everlasting account.</p>
        </div>

        {success ? (
          <div className="p-5 bg-[#06D6A0]/15 border border-[#06D6A0]/40 rounded-2xl text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#06D6A0] mx-auto" />
            <p className="text-sm font-bold text-[#06D6A0]">Password updated!</p>
            <p className="text-xs text-[#8A9AAF]">Redirecting you to sign in…</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {!accessToken && (
              <div className="p-3 bg-[#C84B1A]/15 border border-[#C84B1A]/40 text-[#F4F1EC] rounded-xl flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-[#C84B1A] shrink-0 mt-0.5" />
                <span>No reset token was detected in this URL. Please open the link directly from your email or request a new one.</span>
              </div>
            )}

            {error && (
              <div className="p-3 bg-[#C84B1A]/20 border border-[#C84B1A] text-[#C84B1A] rounded-xl font-bold">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[#8A9AAF] uppercase font-bold mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full p-3 bg-[#080A0F] border border-white/10 rounded-xl text-[#F4F1EC] outline-none focus:border-[#C8961E]"
              />
            </div>

            <div>
              <label className="block text-[#8A9AAF] uppercase font-bold mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="w-full p-3 bg-[#080A0F] border border-white/10 rounded-xl text-[#F4F1EC] outline-none focus:border-[#C8961E]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !accessToken}
              className="w-full py-3.5 bg-[#C8961E] text-[#080A0F] rounded-xl font-bold uppercase tracking-wider hover:bg-[#C8961E]/90 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Updating Password…' : 'Update Password'}
            </button>
          </form>
        )}

        <div className="text-center text-xs text-[#8A9AAF]">
          <Link href="/forgot-password" className="hover:text-[#C8961E]">
            Request a new reset link
          </Link>
        </div>
      </div>
    </main>
  );
}

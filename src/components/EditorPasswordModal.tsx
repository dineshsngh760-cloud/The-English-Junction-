import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Eye, EyeOff, X, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';

interface EditorPasswordModalProps {
  open: boolean;
  onClose: () => void;
  onUnlocked: (token: string) => void;
}

export const EditorPasswordModal: React.FC<EditorPasswordModalProps> = ({
  open,
  onClose,
  onUnlocked,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Please enter the owner password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/editor/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setError('Website Editor needs the live backend server. Static hosting (like GitHub Pages) displays the site in read-only mode.');
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.token) {
        setError(json.error || 'Incorrect password. Please try again.');
        return;
      }
      setPassword('');
      setError(null);
      onUnlocked(json.token);
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setPassword('');
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="editor-lock-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#04070D]/80 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md rounded-2xl bg-[#0F182B] border border-white/12 shadow-[0_32px_90px_rgba(0,0,0,0.65)] overflow-hidden"
          >
            {/* Subtle top sapphire-gold accent line */}
            <div className="h-[2px] w-full bg-gradient-to-r from-[#4B7BFF] via-[#6E96FF] to-[#F5B951]" />

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close password dialog"
              className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-[#9FB0CC] hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-7 sm:p-8">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#4B7BFF]/25 to-[#F5B951]/20 border border-[#4B7BFF]/35 flex items-center justify-center text-[#F5B951] mb-5">
                <Lock className="w-5 h-5" />
              </div>

              <h3
                id="editor-lock-title"
                className="font-heading text-2xl font-bold text-white tracking-tight"
              >
                Unlock Website Editor
              </h3>
              <p className="mt-2 text-sm text-[#9FB0CC] leading-relaxed">
                Enter the owner password to edit text, images, courses, schedules, and theme settings for The English Junction.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="editor-password-input"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#9FB0CC] mb-2"
                  >
                    Owner Password
                  </label>
                  <div className="relative">
                    <input
                      id="editor-password-input"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      autoFocus
                      autoComplete="current-password"
                      placeholder="Enter editor password"
                      className="w-full rounded-xl bg-[#070B14] border border-white/15 focus:border-[#4B7BFF] focus:ring-2 focus:ring-[#4B7BFF]/25 text-white placeholder-[#5B6E91] px-4 py-3 pr-11 text-sm outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7D91B5] hover:text-white transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-rose-500/12 border border-rose-400/25 px-3.5 py-2.5 text-xs text-rose-200">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-[#4B7BFF] to-[#3B66EB] hover:from-[#5C89FF] hover:to-[#4B7BFF] disabled:opacity-60 text-white font-semibold py-3 px-4 text-sm flex items-center justify-center gap-2 shadow-[0_12px_28px_rgba(75,123,255,0.28)] transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Unlock Editor
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 text-[11px] text-[#7D91B5] flex items-center gap-1.5">
                <Lock className="w-3 h-3 shrink-0" />
                Verified securely on the server. Sessions expire automatically after 12 hours.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

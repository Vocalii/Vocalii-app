import { useState } from 'react';
import { Check, X, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../../lib/supabase';
import OnboardingLogo from './OnboardingLogo';

interface Props {
  // Called once the password has actually been updated — App.tsx then resumes its normal
  // auth-gated render (the recovery session is already a valid signed-in session, so this
  // doesn't need to sign the user in again, just stop showing this screen).
  onDone: () => void;
}

// Shown in place of the whole app whenever Supabase fires a PASSWORD_RECOVERY auth event (the
// user followed the "reset password" email link) — see App.tsx's onAuthStateChange. Without this,
// that link just silently signs them into a session with their OLD password still unchanged and
// nothing prompting them to set a new one, which is indistinguishable from "reset doesn't work".
export default function ResetPasswordScreen({ onDone }: Props) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isFormValid = password.length >= 6 && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    setIsLoading(true);
    setErrorMsg('');

    const { error } = await supabase.auth.updateUser({ password });
    setIsLoading(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg('Password updated — continuing...');
    setTimeout(onDone, 900);
  };

  return (
    <div className="min-h-screen bg-[#090b0e] text-zinc-100 flex items-center justify-center p-4 font-sans relative overflow-hidden selection:bg-[#17A9C9]/30 selection:text-white">
      <div
        className="absolute top-[-10%] right-[-10%] w-[800px] h-[800px] rounded-full blur-[160px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(33,232,255,0.24) 0%, rgba(23,169,201,0.13) 45%, transparent 75%)' }}
      />
      <div
        className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full blur-[140px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.2) 0%, rgba(139,92,246,0.1) 45%, transparent 75%)' }}
      />

      <div className="w-full max-w-sm bg-[#111317] border border-zinc-900 rounded-[32px] shadow-[0_32px_96px_rgba(0,0,0,0.7)] p-8 sm:p-10 relative z-10">
        <div className="flex items-center mb-8">
          <OnboardingLogo />
        </div>

        <h2 className="text-2xl font-light font-display tracking-tight text-white mb-1">Set a new password</h2>
        <p className="text-xs text-zinc-500 leading-normal mb-8 font-normal">
          Choose a new password for your account to finish resetting it.
        </p>

        <AnimatePresence mode="popLayout">
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              className="mb-4 p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-[11px] text-rose-400 flex items-center gap-2"
            >
              <X className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
              <span>{errorMsg}</span>
            </motion.div>
          )}
          {successMsg && (
            <motion.div
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              className="mb-4 p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-[11px] text-emerald-400 flex items-center gap-2"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>{successMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium text-zinc-400 tracking-wider mb-1.5 ml-0.5">New password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                disabled={isLoading}
                className="w-full pl-4 pr-10 py-2.5 bg-[#171a22] border border-zinc-700/80 focus:border-[#17A9C9] focus:ring-4 focus:ring-[#17A9C9]/15 rounded-xl text-xs text-white placeholder-zinc-500 transition-all outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-400 hover:text-zinc-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 tracking-wider mb-1.5 ml-0.5">Confirm new password</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={isLoading}
              className="w-full px-4 py-2.5 bg-[#171a22] border border-zinc-700/80 focus:border-[#17A9C9] focus:ring-4 focus:ring-[#17A9C9]/15 rounded-xl text-xs text-white placeholder-zinc-500 transition-all outline-none"
            />
            {confirmPassword.length > 0 && password !== confirmPassword && (
              <p className="text-[11px] text-rose-400 mt-1.5 ml-0.5">Passwords don't match.</p>
            )}
          </div>

          <div className="w-full pt-2">
            <button
              type="submit"
              disabled={!isFormValid || isLoading}
              className={`w-full flex items-center justify-center gap-3 py-3 rounded-xl transition-all duration-300 ${!isFormValid || isLoading
                ? 'bg-zinc-900/40 border border-zinc-800/80 cursor-not-allowed opacity-80'
                : 'bg-gradient-to-r from-[#17A9C9]/25 to-[#17A9C9]/10 hover:from-[#17A9C9]/35 hover:to-[#17A9C9]/15 border border-[#17A9C9]/60 hover:border-[#17A9C9]/80 shadow-[0_0_20px_rgba(23,169,201,0.12)] group cursor-pointer'
                }`}
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                  <span className="text-[12px] font-medium tracking-wide text-cyan-300 uppercase">Updating...</span>
                </div>
              ) : (
                <span className={`text-[12px] tracking-widest uppercase transition-colors duration-300 ${!isFormValid || isLoading ? 'text-zinc-400 font-light' : 'text-cyan-300 group-hover:text-[#21e8ff] font-medium'}`}>
                  Update Password
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';
import { authApi } from '../lib/api.js';
import { Button } from '../components/Button.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';
import { GoogleSignInButton } from '../components/GoogleSignInButton.jsx';

const pageCopy = {
  '/sign-in': ['Sign in', 'Welcome back.'],
  '/register': ['Create an account', 'Join EduBot.'],
  '/forgot-password': ['Forgot your password?', 'Enter your email and we will send you a reset link.'],
  '/reset-password': ['Set a new password', 'Choose a new password for your EduBot account.']
};

export function AccountUnavailablePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { register, signIn, signInWithGoogle } = useAuth();
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [title, subtitle] = pageCopy[location.pathname] || pageCopy['/sign-in'];
  const isSignIn = location.pathname === '/sign-in';
  const isRegister = location.pathname === '/register';
  const isForgotPassword = location.pathname === '/forgot-password';
  const isResetPassword = location.pathname === '/reset-password';
  const resetToken = new URLSearchParams(location.search).get('token') || '';
  const [confirmPassword, setConfirmPassword] = useState('');
  const [success, setSuccess] = useState('');

  async function submitAccount(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (isForgotPassword) {
        await authApi.forgotPassword(email);
        setSuccess('If an account exists for that email, a reset link has been sent.');
        return;
      }

      if (isResetPassword) {
        if (!resetToken) {
          throw new Error('This reset link is invalid or expired.');
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        await authApi.resetPassword({ token: resetToken, password });
        setSuccess('Your password has been reset. You can sign in now.');
        return;
      }

      if (isRegister) {
        await register({ name, email, password });
      } else {
        await signIn({ email, password });
      }
      navigate('/');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleGoogleCredential(credential) {
    setError('');
    setIsGoogleSigningIn(true);

    try {
      await signInWithGoogle(credential);
      navigate('/');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsGoogleSigningIn(false);
    }
  }

  return (
    <div className="relative grid min-h-dvh place-items-center bg-[var(--bg)] px-5 py-10">
      <Link to="/" aria-label="Back to tutor" className="absolute left-5 top-5 grid size-10 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"><ArrowLeft size={20} aria-hidden="true" /></Link>
      <main className="w-full max-w-md text-center">
        <Link to="/" className="mx-auto inline-flex items-center gap-2 text-sm font-bold text-[var(--text)]"><span className="grid size-9 place-items-center rounded-xl bg-[var(--primary-600)] text-white"><LockKeyhole size={17} aria-hidden="true" /></span>EduBot AI</Link>
        <section className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-left shadow-[0_14px_36px_rgba(23,23,37,0.06)] sm:p-8">
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-[var(--text)]">{title}</h1>
          {(isSignIn || isRegister || isForgotPassword || isResetPassword) ? (
            <form className="mt-6 space-y-4" onSubmit={submitAccount}>
              {isRegister && <label className="block text-sm font-semibold text-[var(--text)]">Name<input className="field mt-2" type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" minLength="2" required /></label>}
              {(isSignIn || isRegister || isForgotPassword) && <label className="block text-sm font-semibold text-[var(--text)]">Email<input className="field mt-2" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email address" required /></label>}
              {(isSignIn || isRegister || isResetPassword) && <label className="block text-sm font-semibold text-[var(--text)]">Password<input className="field mt-2" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" minLength="8" required /></label>}
              {isResetPassword && <label className="block text-sm font-semibold text-[var(--text)]">Confirm password<input className="field mt-2" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" minLength="8" required /></label>}
              {isSignIn && <Link to="/forgot-password" className="block text-right text-xs font-semibold text-[var(--primary-700)] hover:underline">Forgot password?</Link>}
              {error && <StatusMessage type="error">{error}</StatusMessage>}
              {success && <StatusMessage type="success">{success}</StatusMessage>}
              <Button type="submit" className="w-full">{isRegister ? 'Create account' : isForgotPassword ? 'Send reset link' : isResetPassword ? 'Set new password' : 'Sign in'}</Button>
            </form>
          ) : (
            <>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">{subtitle}</p>
              {error && <StatusMessage className="mt-5" type="error">{error}</StatusMessage>}
            </>
          )}
          {(isSignIn || isRegister) && <>
            <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-tertiary)]"><span className="h-px flex-1 bg-[var(--border)]" />or<span className="h-px flex-1 bg-[var(--border)]" /></div>
            {isGoogleSigningIn ? <p className="text-center text-sm text-[var(--text-secondary)]">Signing in with Google...</p> : <GoogleSignInButton onCredential={handleGoogleCredential} onError={setError} />}
          </>}
          {isSignIn && <p className="mt-4 text-center text-sm text-[var(--text-secondary)]">Don&apos;t have an account? <Link to="/register" className="font-semibold text-[var(--primary-700)] hover:underline">Register</Link></p>}
          {isRegister && <Link to="/sign-in" className="mt-4 block text-center text-sm font-semibold text-[var(--primary-700)] hover:underline">Already have an account? Sign in</Link>}
          {isForgotPassword && <Link to="/sign-in" className="mt-4 block text-center text-sm font-semibold text-[var(--primary-700)] hover:underline">Back to sign in</Link>}
          {isResetPassword && success && <Link to="/sign-in" className="mt-4 block text-center text-sm font-semibold text-[var(--primary-700)] hover:underline">Sign in</Link>}
        </section>
      </main>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { useAdminAuth } from './AuthContext';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { NoIndexMetadata } from '../app/components/PublicSeo';

export function AdminLoginPage() {
  const { user, approved, loading } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  if (loading) return <main className="admin-login-screen"><p>Checking your account…</p></main>;
  if (user && approved) return <Navigate to="/admin" replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    if (!supabase) {
      setErrorMessage('Supabase is not configured. Set its URL and publishable key before signing in.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Supabase did not return a signed-in user.');

      const { data: approval, error: approvalError } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle();
      if (approvalError) throw new Error(approvalError.message);
      if (!approval) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          throw new Error(`This account is not approved, and sign-out failed: ${signOutError.message}`);
        }
        throw new Error('This account is not on the approved admin list.');
      }

      navigate('/admin', { replace: true });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="admin-login-screen">
      <NoIndexMetadata />
      <div className="admin-login-card">
        <Link to="/" className="admin-login-back"><ArrowLeft size={15} /> Public website</Link>
        <span className="admin-brand__mark admin-login-mark">K</span>
        <p className="admin-kicker">KRISHNA ENTERPRISES</p>
        <h1>Admin sign in</h1>
        <p className="admin-login-copy">Sign in with an approved Supabase account to manage the website.</p>
        {!supabaseConfigured && (
          <div className="admin-alert admin-alert--info" role="status">
            Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in your local environment to enable sign in.
          </div>
        )}
        {errorMessage && <div className="admin-alert admin-alert--error" role="alert">{errorMessage}</div>}
        <form className="admin-form" onSubmit={(event) => void submit(event)}>
          <label>Email address
            <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>Password
            <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <button type="submit" className="admin-button admin-button--full" disabled={isSubmitting || !supabaseConfigured}>
            <KeyRound size={15} /> {isSubmitting ? 'Verifying…' : 'Sign in securely'}
          </button>
        </form>
        <p className="admin-login-footnote">Admin access is granted only to accounts approved in Supabase.</p>
      </div>
    </main>
  );
}

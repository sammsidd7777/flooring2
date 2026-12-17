import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { Outlet } from 'react-router';
import { requireSupabase, supabase, supabaseConfigured } from '../lib/supabase';

interface AdminAuthState {
  user: User | null;
  loading: boolean;
  approved: boolean;
  error: string | null;
}

const AdminAuthContext = createContext<AdminAuthState>({
  user: null,
  loading: true,
  approved: false,
  error: null,
});

export function AdminAuthProvider() {
  const [state, setState] = useState<AdminAuthState>({
    user: null,
    loading: true,
    approved: false,
    error: null,
  });

  useEffect(() => {
    if (!supabase) {
      setState({ user: null, loading: false, approved: false, error: null });
      return;
    }

    let active = true;
    let authEventSeen = false;
    let verificationSequence = 0;
    const verify = async (user: User | null) => {
      const currentVerification = ++verificationSequence;
      if (!user) {
        if (active && currentVerification === verificationSequence) {
          setState({ user: null, loading: false, approved: false, error: null });
        }
        return;
      }

      try {
        const { data, error } = await requireSupabase()
          .from('admin_users')
          .select('user_id')
          .eq('user_id', user.id)
          .maybeSingle();
        if (error) throw new Error(error.message);
        if (active && currentVerification === verificationSequence) {
          setState({
            user,
            loading: false,
            approved: Boolean(data),
            error: null,
          });
        }
      } catch (error) {
        if (active && currentVerification === verificationSequence) {
          setState({
            user,
            loading: false,
            approved: false,
            error: error instanceof Error ? error.message : 'Could not verify admin access.',
          });
        }
      }
    };

    void requireSupabase().auth.getSession().then(({ data, error }) => {
      if (authEventSeen) return;
      if (error) {
        if (active) setState({ user: null, loading: false, approved: false, error: error.message });
        return;
      }
      void verify(data.session?.user ?? null);
    }).catch((error: unknown) => {
      if (active && !authEventSeen) {
        setState({
          user: null,
          loading: false,
          approved: false,
          error: error instanceof Error ? error.message : 'Could not load the Supabase session.',
        });
      }
    });

    const { data: listener } = requireSupabase().auth.onAuthStateChange((_event, session) => {
      authEventSeen = true;
      if (!session?.user) {
        void verify(null);
        return;
      }
      if (active) setState({ user: session.user, loading: true, approved: false, error: null });
      queueMicrotask(() => void verify(session.user));
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return (
    <AdminAuthContext.Provider value={state}>
      <Outlet />
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}

export function AdminLoginRoute({ children }: { children: ReactNode }) {
  return (
    <AdminAuthContext.Provider value={{ user: null, loading: false, approved: false, error: null }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export { supabaseConfigured };

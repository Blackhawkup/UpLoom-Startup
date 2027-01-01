import React, { useEffect, useState } from 'react';
import { EmployeeStoreData, SessionUser } from '../../types/employee';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient';
import {
  sbGetCurrentSession,
  sbSignIn,
  sbSignOut,
  sbUpdateEmployeeProfile,
} from '../../services/supabaseStore';
import { LoginView } from './LoginView';
import { OnboardingView } from './OnboardingView';
import { AdminDashboard } from './AdminDashboard';
import { EmployeeDashboard } from './EmployeeDashboard';
import { ManagerDashboard } from './ManagerDashboard';
import { DeveloperDashboard } from './DeveloperDashboard';

interface EmployeePortalProps {
  onBackToSite: () => void;
}

export const EmployeePortal: React.FC<EmployeePortalProps> = ({ onBackToSite }) => {
  const [store, setStore] = useState<EmployeeStoreData | null>(null);
  const [session, setSession] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    sbGetCurrentSession()
      .then((res) => {
        if (!active) return;
        if (res) {
          setSession(res.session);
          setStore(res.store);
        } else {
          setSession(null);
          setStore(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setSession(null);
        setStore(null);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleLogin = async (email: string, password: string): Promise<string | null> => {
    if (!isSupabaseConfigured) {
      return 'Supabase environment variables are missing. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';
    }
    const res = await sbSignIn(email, password);
    if (!res.ok) return res.error;
    setStore(res.store);
    setSession(res.session);
    return null;
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await sbSignOut();
    }
    setSession(null);
    setStore(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFBFC] flex items-center justify-center px-4">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-uploom-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-mono text-xs uppercase tracking-wider text-gray-500">
            Loading UpLoom Portal...
          </p>
        </div>
      </div>
    );
  }

  if (!session || !store) {
    return (
      <LoginView
        onLogin={handleLogin}
        onBackToSite={onBackToSite}
        modeNotice={
          isSupabaseConfigured
            ? undefined
            : 'Backend not configured · Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY'
        }
      />
    );
  }

  if (session.role === 'admin') {
    return (
      <AdminDashboard
        store={store}
        onStoreChange={setStore}
        onLogout={() => {
          void handleLogout();
        }}
        onBackToSite={onBackToSite}
      />
    );
  }

  if (session.role === 'manager') {
    const currentManager = store.managers.find(
      (mgr) => mgr.id === session.id && !mgr.deletedAt
    );

    if (!currentManager) {
      return (
        <LoginView
          onLogin={handleLogin}
          onBackToSite={onBackToSite}
          modeNotice="Your manager account is inactive or could not be loaded."
        />
      );
    }

    if (currentManager.needsOnboarding) {
      return (
        <OnboardingView
          employee={currentManager}
          onLogout={() => {
            void handleLogout();
          }}
          onComplete={async (payload) => {
            const res = await sbUpdateEmployeeProfile(currentManager.id, {
              ...payload,
              completeOnboarding: true,
            });
            if (!res.ok) return res.error;
            setStore(res.store);
            setSession({ ...session, email: res.employee.email });
            return null;
          }}
        />
      );
    }

    return (
      <ManagerDashboard
        manager={currentManager}
        store={store}
        onStoreChange={setStore}
        onLogout={() => {
          void handleLogout();
        }}
        onBackToSite={onBackToSite}
      />
    );
  }

  if (session.role === 'developer') {
    const currentDeveloper = store.developers.find(
      (dev) => dev.id === session.id && !dev.deletedAt
    );

    if (!currentDeveloper) {
      return (
        <LoginView
          onLogin={handleLogin}
          onBackToSite={onBackToSite}
          modeNotice="Your developer account is inactive or could not be loaded."
        />
      );
    }

    if (currentDeveloper.needsOnboarding) {
      return (
        <OnboardingView
          employee={currentDeveloper}
          onLogout={() => {
            void handleLogout();
          }}
          onComplete={async (payload) => {
            const res = await sbUpdateEmployeeProfile(currentDeveloper.id, {
              ...payload,
              completeOnboarding: true,
            });
            if (!res.ok) return res.error;
            setStore(res.store);
            setSession({ ...session, email: res.employee.email });
            return null;
          }}
        />
      );
    }

    return (
      <DeveloperDashboard
        developer={currentDeveloper}
        store={store}
        onStoreChange={setStore}
        onLogout={() => {
          void handleLogout();
        }}
        onBackToSite={onBackToSite}
      />
    );
  }

  const currentEmployee = store.employees.find(
    (emp) => emp.id === session.id && !emp.deletedAt
  );

  if (!currentEmployee) {
    return (
      <LoginView
        onLogin={handleLogin}
        onBackToSite={onBackToSite}
        modeNotice="Your account is inactive or could not be loaded."
      />
    );
  }

  if (currentEmployee.needsOnboarding) {
    return (
      <OnboardingView
        employee={currentEmployee}
        onLogout={() => {
          void handleLogout();
        }}
        onComplete={async (payload) => {
          const res = await sbUpdateEmployeeProfile(currentEmployee.id, {
            ...payload,
            completeOnboarding: true,
          });
          if (!res.ok) return res.error;
          setStore(res.store);
          setSession({ ...session, email: res.employee.email });
          return null;
        }}
      />
    );
  }

  return (
    <EmployeeDashboard
      employee={currentEmployee}
      store={store}
      onStoreChange={setStore}
      onLogout={() => {
        void handleLogout();
      }}
      onBackToSite={onBackToSite}
    />
  );
};

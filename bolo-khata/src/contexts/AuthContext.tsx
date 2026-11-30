import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../utils/supabase';
import type { Profile } from '../types';

interface Session {
  access_token: string;
  user?: {
    id: string;
    email?: string;
    [key: string]: unknown;
  };
}

interface AuthContextType {
  session: Session | null;
  user: Session['user'] | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string, shopName: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  updateLanguage: (language: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<Session['user'] | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const updateSession = useCallback((newSession: Session | null) => {
    setSession(newSession);
    setUser(newSession?.user ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      updateSession(session as unknown as Session);
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        updateSession(newSession as unknown as Session);
      }
    );

    return () => subscription.unsubscribe();
  }, [updateSession]);

  useEffect(() => {
    if (user) {
      fetchProfile();
    } else {
      setProfile(null);
    }
  }, [user]);

  const fetchProfile = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error && error.code === 'PGRST116') {
      // Profile not found, let's create it
      const { data: newData, error: insertError } = await supabase.from('profiles').insert({
        id: user.id,
        shop_name: 'Shop', // Default name
        preferred_language: 'hi',
      }).select().single();

      if (!insertError) {
        setProfile(newData as Profile);
      }
    } else if (error) {
      console.error('Error fetching profile:', error);
    } else {
      setProfile(data as Profile);
    }
  }, [user]);

  const signUp = useCallback(async (email: string, password: string, shopName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          shop_name: shopName,
          preferred_language: 'hi',
        },
      },
    });

    if (error) return { error };

    if (data.user) {
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        shop_name: shopName,
        preferred_language: 'hi',
      });

      if (profileError) return { error: profileError };
    }

    return { error: null };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    return { error };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const updateLanguage = useCallback(async (language: string) => {
    if (!user) return { error: new Error('User not authenticated') };

    const { error } = await supabase
      .from('profiles')
      .update({ preferred_language: language })
      .eq('id', user.id);

    if (!error) {
      setProfile(prev => prev ? { ...prev, preferred_language: language } : null);
    }

    return { error };
  }, [user]);

  const value = {
    session,
    user,
    profile,
    loading,
    signUp,
    signIn,
    signOut,
    updateLanguage,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
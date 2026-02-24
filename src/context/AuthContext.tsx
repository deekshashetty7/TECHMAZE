import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { User } from '@supabase/supabase-js';

const DEMO_STORAGE_KEY = 'techmaze_demo_user';
const DEMO_USER_ID = 'demo-user';

/** Demo user for using the app without Supabase (e.g. when auth server is unreachable). */
export const DEMO_USER: User = {
  id: DEMO_USER_ID,
  email: 'demo@techmaze.local',
  app_metadata: {},
  user_metadata: { username: 'Demo User' },
  aud: 'authenticated',
  created_at: new Date().toISOString(),
} as User;

export function isDemoUser(u: User | null): boolean {
  return u?.id === DEMO_USER_ID;
}

interface AuthContextType {
  user: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, username: string) => Promise<void>;
  signOut: () => Promise<void>;
  enableDemoMode: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const enableDemoMode = () => {
    localStorage.setItem(DEMO_STORAGE_KEY, 'true');
    setUser(DEMO_USER);
  };

  useEffect(() => {
    if (localStorage.getItem(DEMO_STORAGE_KEY) === 'true') {
      setUser(DEMO_USER);
      return;
    }

    // Check active sessions and set user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    }).catch(error => {
      const msg = error?.message ?? '';
      const isNetworkError = msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('Cannot reach Supabase') || msg.includes('Load failed');
      if (isNetworkError) {
        // Auth server unreachable — auto-enable demo mode so the app works without Supabase
        localStorage.setItem(DEMO_STORAGE_KEY, 'true');
        setUser(DEMO_USER);
      }
      console.warn('Session check:', isNetworkError ? 'Supabase unreachable, using app without account' : msg);
    });

    // Listen for changes on auth state
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, username: string) => {
    try {
      console.log('Starting signup process for:', email);
      
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            username // Store username in user metadata
          }
        }
      });

      console.log('Auth signup response:', { authData, authError });

      if (authError) {
        console.error('Auth error details:', authError);
        throw authError;
      }

      if (!authData.user) {
        throw new Error('No user returned from signup');
      }

      console.log('User created:', authData.user.id);
      console.log('Creating profile for user...');

      // Create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([{ 
          id: authData.user.id, 
          username,
          updated_at: new Date().toISOString()
        }]);

      if (profileError) {
        console.error('Profile creation error:', profileError);
        
        // Check if it's a duplicate username error
        if (profileError.code === '23505' && profileError.message.includes('username')) {
          throw new Error('username already exists');
        }
        
        throw new Error(`Failed to create profile: ${profileError.message}`);
      }

      console.log('Profile created successfully');
      
      // Set the user if auto-confirm is enabled
      if (authData.session) {
        setUser(authData.user);
      }
      
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('Sign in error details:', error);
        throw new Error(error.message);
      }
    } catch (error) {
      console.error('Sign in error:', error);
      if (error instanceof Error) {
        throw new Error(`Sign in failed: ${error.message}`);
      } else {
        throw new Error('An unexpected error occurred during sign in');
      }
    }
  };

  const signOut = async () => {
    if (user?.id === DEMO_USER_ID) {
      localStorage.removeItem(DEMO_STORAGE_KEY);
      setUser(null);
      return;
    }
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Sign out error details:', error);
        throw new Error(error.message);
      }
      setUser(null);
    } catch (error) {
      console.error('Sign out error:', error);
      if (error instanceof Error) {
        throw new Error(`Sign out failed: ${error.message}`);
      } else {
        throw new Error('An unexpected error occurred during sign out');
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, signOut, enableDemoMode }}>
      {children}
    </AuthContext.Provider>
  );
}
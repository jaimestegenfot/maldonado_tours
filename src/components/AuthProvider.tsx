'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import type { Perfil, RolUsuario } from '@/lib/supabase/types';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  company?: string;
  role: RolUsuario;
  perfil: Perfil | null;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  logout: () => Promise<void>;
  refreshPerfil: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function mapToAuthUser(authUser: SupabaseAuthUser, perfil: Perfil | null): AuthUser {
  const metadataName =
    typeof authUser.user_metadata?.nombre_completo === 'string'
      ? authUser.user_metadata.nombre_completo
      : undefined;

  return {
    id: authUser.id,
    email: perfil?.correo || authUser.email || '',
    name:
      perfil?.nombre_completo ||
      metadataName ||
      authUser.email?.split('@')[0] ||
      'Usuario',
    company: perfil?.empresa || undefined,
    role: perfil?.rol || 'operador',
    perfil,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const loadPerfil = useCallback(
    async (userId: string): Promise<Perfil | null> => {
      const { data, error } = await supabase
        .from('perfiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error al cargar perfil:', error);
        return null;
      }
      return (data as Perfil) || null;
    },
    [supabase]
  );

  const syncSession = useCallback(
    async (authUser: SupabaseAuthUser | null) => {
      if (!authUser) {
        setUser(null);
        return;
      }
      const perfil = await loadPerfil(authUser.id);
      setUser(mapToAuthUser(authUser, perfil));
    },
    [loadPerfil]
  );

  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (mounted) {
          await syncSession(session?.user ?? null);
        }
      } catch (error) {
        console.error('Error al inicializar sesión:', error);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      // Evita bloquear el callback interno de Supabase Auth
      setTimeout(() => {
        if (!mounted) return;
        syncSession(session?.user ?? null).finally(() => {
          if (mounted) setLoading(false);
        });
      }, 0);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, syncSession]);

  useEffect(() => {
    if (loading) return;

    if (pathname?.startsWith('/dashboard') && !user) {
      router.replace('/auth/login');
      return;
    }

    if (pathname?.startsWith('/admin') && (!user || user.role !== 'admin')) {
      router.replace('/');
    }
  }, [loading, pathname, user, router]);

  const refreshPerfil = useCallback(async () => {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (authUser) {
      await syncSession(authUser);
    }
  }, [supabase, syncSession]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    router.push('/');
    router.refresh();
  }, [supabase, router]);

  return (
    <AuthContext.Provider value={{ user, loading, logout, refreshPerfil }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

import React, { createContext, useContext, useEffect, useState } from 'react';
import { neon } from '@/lib/neon';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (nome: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function ensureArenaRecord(user: AuthUser, nomeFallback?: string) {
  try {
    const { error } = await neon
      .from('arenas')
      .upsert(
        {
          owner_id: user.id,
          nome: nomeFallback || user.name || 'Minha Arena',
          email: user.email,
        },
        { onConflict: 'email' }
      );
    if (error) {
      console.error('Erro ao sincronizar arena:', error);
    }
  } catch (err) {
    console.error('Erro inesperado ao sincronizar arena:', err);
  }
}

function formatAuthError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (
    message.includes('INVALID_ORIGIN') ||
    message.includes('403') ||
    message.toLowerCase().includes('origin')
  ) {
    return 'Origem não autorizada (403 / INVALID_ORIGIN). Cadastre este domínio nos Trusted Domains do Neon Auth.';
  }
  if (message.toLowerCase().includes('invalid') || message.toLowerCase().includes('credentials')) {
    return 'Email ou senha inválidos. Verifique seus dados e tente novamente.';
  }
  return message || 'Ocorreu um erro na autenticação. Tente novamente.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const res = await neon.auth.getSession();
        const sessionUser = res?.data?.user;
        if (active && sessionUser) {
          const authUser: AuthUser = {
            id: sessionUser.id,
            email: sessionUser.email,
            name: sessionUser.name,
          };
          await ensureArenaRecord(authUser);
          if (active) setUser(authUser);
        } else if (active) {
          // Modo aberto: autentica automaticamente em segundo plano para liberar JWT da Neon Data API
          const devEmail = 'arena@q8arena.com.br';
          const devPass = 'Q8ArenaDev2026!';
          let u: { id: string; email: string; name?: string } | undefined;
          try {
            const loginRes = await neon.auth.signIn.email({ email: devEmail, password: devPass });
            u = loginRes?.data?.user;
          } catch {
            // Conta ainda não existe — criar abaixo
          }
          if (!u) {
            try {
              const signUpRes = await neon.auth.signUp.email({
                email: devEmail,
                password: devPass,
                name: 'Q8 Arena',
              });
              u = signUpRes?.data?.user;
            } catch (signUpErr) {
              console.error('Erro ao criar conta dev automática:', signUpErr);
            }
          }
          if (active && u) {
            const authUser: AuthUser = { id: u.id, email: u.email, name: u.name };
            await ensureArenaRecord(authUser, 'Q8 Arena');
            if (active) setUser(authUser);
          }
        }
      } catch (err) {
        console.error('Erro ao restaurar sessão:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSession();
    return () => {
      active = false;
    };
  }, []);

  async function signIn(email: string, password: string) {
    try {
      const res = await neon.auth.signIn.email({ email, password });
      if (res.error) {
        throw new Error(res.error.message || 'Falha ao entrar.');
      }
      const sessionUser = res.data?.user;
      if (sessionUser) {
        const authUser: AuthUser = {
          id: sessionUser.id,
          email: sessionUser.email,
          name: sessionUser.name,
        };
        setUser(authUser);
        await ensureArenaRecord(authUser);
      }
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }

  async function signUp(nome: string, email: string, password: string) {
    try {
      const res = await neon.auth.signUp.email({
        email,
        password,
        name: nome,
      });
      if (res.error) {
        throw new Error(res.error.message || 'Falha ao criar conta.');
      }
      const sessionUser = res.data?.user;
      if (sessionUser) {
        const authUser: AuthUser = {
          id: sessionUser.id,
          email: sessionUser.email,
          name: nome,
        };
        setUser(authUser);
        await ensureArenaRecord(authUser, nome);
      }
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }

  async function signOut() {
    await neon.auth.signOut();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}

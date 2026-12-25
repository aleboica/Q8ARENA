import { useCallback, useEffect, useState } from 'react';
import { neon } from '@/lib/neon';
import { useAuth } from '@/contexts/AuthContext';

export interface Arena {
  id: string;
  owner_id: string;
  nome: string;
  email: string;
  logo_url?: string | null;
}

export function useArena() {
  const { user, loading: authLoading } = useAuth();
  const [arena, setArena] = useState<Arena | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchArena = useCallback(async () => {
    if (authLoading) return;
    try {
      let base: Arena | null = null;

      if (user) {
        const { data } = await neon
          .from('arenas')
          .select('id, owner_id, nome, email')
          .eq('owner_id', user.id)
          .limit(1);

        if (data && data.length > 0) {
          base = data[0] as Arena;
        } else {
          const { data: created } = await neon
            .from('arenas')
            .upsert(
              {
                owner_id: user.id,
                nome: user.name || 'Q8 Arena',
                email: user.email,
              },
              { onConflict: 'email' }
            )
            .select('id, owner_id, nome, email');
          if (created && created.length > 0) {
            base = created[0] as Arena;
          }
        }
      }

      if (!base) {
        const { data } = await neon
          .from('arenas')
          .select('id, owner_id, nome, email')
          .limit(1);
        if (data && data.length > 0) {
          base = data[0] as Arena;
        }
      }

      if (base) {
        const { data: settings } = await neon
          .from('arena_settings')
          .select('nome_arena, logo_url')
          .eq('arena_id', base.id)
          .limit(1);

        const s = settings && settings.length > 0 ? settings[0] : null;
        setArena({
          ...base,
          nome: s?.nome_arena || base.nome,
          logo_url: s?.logo_url || null,
        });
      }
    } catch (err) {
      console.error('Erro ao buscar arena:', err);
    } finally {
      setLoading(false);
    }
  }, [user, authLoading]);

  useEffect(() => {
    fetchArena();
    const handler = () => {
      fetchArena();
    };
    window.addEventListener('q8-arena-updated', handler);
    return () => window.removeEventListener('q8-arena-updated', handler);
  }, [fetchArena]);

  return { arena, loading };
}

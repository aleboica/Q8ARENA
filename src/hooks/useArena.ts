import { useEffect, useState } from 'react';
import { neon } from '@/lib/neon';
import { useAuth } from '@/contexts/AuthContext';

export interface Arena {
  id: string;
  owner_id: string;
  nome: string;
  email: string;
}

export function useArena() {
  const { user } = useAuth();
  const [arena, setArena] = useState<Arena | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function fetchArena() {
      try {
        const query = neon.from('arenas').select('id, owner_id, nome, email').limit(1);
        const { data, error } = user
          ? await query.eq('owner_id', user.id).single()
          : await query.single();
        if (!error && data && active) {
          setArena(data as Arena);
        }
      } catch (err) {
        console.error('Erro ao buscar arena:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchArena();
    return () => {
      active = false;
    };
  }, [user]);

  return { arena, loading };
}

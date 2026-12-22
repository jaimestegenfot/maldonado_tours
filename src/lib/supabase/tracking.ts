'use client';

import { createClient } from './client';

const SESSION_KEY = 'pem_tours_session_id';
const FAVORITES_KEY = 'pem_tours_favoritos';

export function getAnonSessionId(): string {
  if (typeof window === 'undefined') return '';

  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `sess-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

export function getLocalFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function isLocalFavorite(destinoId: string): boolean {
  return getLocalFavorites().includes(destinoId);
}

export async function registrarVista(destinoId: string): Promise<void> {
  const sesionId = getAnonSessionId();
  if (!sesionId) return;

  try {
    const supabase = createClient();
    await supabase.rpc('registrar_vista', {
      p_destino_id: destinoId,
      p_sesion_id: sesionId,
    });
  } catch (error) {
    console.error('Error al registrar vista:', error);
  }
}

export async function toggleFavorito(destinoId: string): Promise<boolean> {
  const sesionId = getAnonSessionId();
  if (!sesionId) return false;

  const favorites = getLocalFavorites();
  const currentlyFavorite = favorites.includes(destinoId);
  const supabase = createClient();

  if (currentlyFavorite) {
    const { error } = await supabase.rpc('eliminar_favorito', {
      p_destino_id: destinoId,
      p_sesion_id: sesionId,
    });
    if (error) {
      console.error('Error al eliminar favorito:', error);
      return true;
    }
    const next = favorites.filter((id) => id !== destinoId);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    return false;
  } else {
    const { error } = await supabase.rpc('registrar_favorito', {
      p_destino_id: destinoId,
      p_sesion_id: sesionId,
    });
    if (error) {
      console.error('Error al registrar favorito:', error);
      return false;
    }
    const next = [...new Set([...favorites, destinoId])];
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    return true;
  }
}

export async function registrarClicWhatsApp(destinoId: string): Promise<void> {
  const sesionId = getAnonSessionId();
  if (!sesionId) return;

  try {
    const supabase = createClient();
    await supabase.rpc('registrar_clic_whatsapp', {
      p_destino_id: destinoId,
      p_sesion_id: sesionId,
    });
  } catch (error) {
    console.error('Error al registrar clic de WhatsApp:', error);
  }
}

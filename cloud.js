// js/cloud.js — Conexión con Supabase (Auth + Base de Datos)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://sxlgwssmrizqvsmojfkx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_-G9Ud3v4PLRjQQrtSWkkEQ_zpmc6fNP';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export function cloudOnAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange(callback);
}

// Registrar usuario; el trigger de Supabase crea su perfil
export async function cloudSignUp({ email, password, lastName, operatorCode, country }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        last_name: lastName || '',
        country: country || '',
        operator_code: operatorCode || 'OP-001',
      },
    },
  });
  if (error) return { ok: false, error: error.message };

  return { ok: true, user: data.user, session: data.session };
}

// Iniciar sesión con correo y contraseña
export async function cloudSignIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  return { ok: true, user: data.user, session: data.session };
}

// Cerrar sesión
export async function cloudSignOut() {
  const { error } = await supabase.auth.signOut();
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// Obtener la sesión actual (si ya inició sesión antes)
export async function cloudGetSession() {
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}

// Cargar perfil + plataformas compradas del usuario desde la nube
export async function cloudLoadUserData(userId) {
  const [{ data: profile, error: pErr }, { data: rigs, error: rErr }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('owned_rigs').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
  ]);

  if (pErr) return { ok: false, error: pErr.message };
  if (rErr) return { ok: false, error: rErr.message };

  return { ok: true, profile, rigs: rigs || [] };
}
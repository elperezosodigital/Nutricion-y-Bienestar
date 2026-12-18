// Nube compartida (Supabase) para comparar el progreso en pareja.
// Solo sube un resumen por día; las comidas, fotos y notas se quedan en el teléfono.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { ResumenDia } from './estadisticas';

const URL_NUBE = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const CLAVE_NUBE = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

export const nubeDisponible = () => URL_NUBE.length > 0 && CLAVE_NUBE.length > 0;

export const supabase = nubeDisponible()
  ? createClient(URL_NUBE, CLAVE_NUBE, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null;

// Renovar la sesión solo con la app al frente (recomendación de Supabase para React Native).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', estado => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export interface PerfilNube {
  id: string;
  nombre: string;
  codigo: string;
  pareja_id: string | null;
}

const cliente = () => {
  if (!supabase) throw new Error('La nube todavía no está configurada.');
  return supabase;
};

const error = (e: { message: string } | null) => {
  if (e) throw new Error(e.message);
};

export async function sesionActual(): Promise<Session | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/** Manda un código de 6 dígitos al correo; no hay contraseñas. */
export async function enviarCodigo(correo: string) {
  const { error: e } = await cliente().auth.signInWithOtp({ email: correo.trim().toLowerCase(), options: { shouldCreateUser: true } });
  error(e);
}

export async function verificarCodigo(correo: string, codigo: string) {
  const { error: e } = await cliente().auth.verifyOtp({ email: correo.trim().toLowerCase(), token: codigo.trim(), type: 'email' });
  error(e);
}

export async function cerrarSesion() {
  await cliente().auth.signOut();
}

/** Crea el perfil si no existe y actualiza el nombre. */
export async function guardarMiPerfil(nombre: string): Promise<PerfilNube> {
  const c = cliente();
  const { data: u } = await c.auth.getUser();
  if (!u.user) throw new Error('Sin sesión');
  const { data: existente, error: e1 } = await c.from('perfiles').select('id,nombre,codigo,pareja_id').eq('id', u.user.id).maybeSingle();
  error(e1);
  if (!existente) {
    const { data, error: e2 } = await c.from('perfiles').insert({ id: u.user.id, nombre }).select('id,nombre,codigo,pareja_id').single();
    error(e2);
    return data as PerfilNube;
  }
  if (nombre && nombre !== existente.nombre) {
    const { error: e3 } = await c.from('perfiles').update({ nombre, actualizado: new Date().toISOString() }).eq('id', u.user.id);
    error(e3);
  }
  return { ...(existente as PerfilNube), nombre: nombre || existente.nombre };
}

export async function perfilPareja(id: string): Promise<PerfilNube | null> {
  const { data, error: e } = await cliente().from('perfiles').select('id,nombre,codigo,pareja_id').eq('id', id).maybeSingle();
  error(e);
  return (data as PerfilNube) ?? null;
}

export async function unirPareja(codigo: string): Promise<string> {
  const { data, error: e } = await cliente().rpc('unir_pareja', { codigo_pareja: codigo });
  error(e);
  return (data as string) || 'tu pareja';
}

export async function separarPareja() {
  const { error: e } = await cliente().rpc('separar_pareja');
  error(e);
}

export async function subirResumenes(usuarioId: string, dias: ResumenDia[]) {
  const filas = dias.map(d => ({
    usuario_id: usuarioId,
    fecha: d.fecha,
    kcal: d.kcal,
    proteina: d.proteina,
    grasa: d.grasa,
    carbos: d.carbos,
    peso_tendencia: d.pesoTendencia,
    pasos: d.pasos,
    sueno_min: d.suenoMin,
    kcal_activas: d.kcalActivas,
    mover: d.mover,
    mover_meta: d.moverMeta,
    ejercicio_min: d.ejercicioMin,
    ejercicio_meta: d.ejercicioMeta,
    de_pie: d.dePie,
    de_pie_meta: d.dePieMeta,
    entrenos: d.entrenos,
    recuperacion: d.recuperacion,
  }));
  const { error: e } = await cliente().from('resumen_diario').upsert(filas, { onConflict: 'usuario_id,fecha' });
  error(e);
}

export async function resumenesDe(usuarioId: string, desde: string, hasta: string): Promise<ResumenDia[]> {
  const { data, error: e } = await cliente()
    .from('resumen_diario')
    .select('*')
    .eq('usuario_id', usuarioId)
    .gte('fecha', desde)
    .lte('fecha', hasta)
    .order('fecha');
  error(e);
  return (data ?? []).map(r => ({
    fecha: r.fecha as string,
    kcal: r.kcal,
    proteina: r.proteina,
    grasa: r.grasa,
    carbos: r.carbos,
    pesoTendencia: r.peso_tendencia != null ? Number(r.peso_tendencia) : null,
    pasos: r.pasos,
    suenoMin: r.sueno_min,
    kcalActivas: r.kcal_activas,
    mover: r.mover ?? null,
    moverMeta: r.mover_meta ?? null,
    ejercicioMin: r.ejercicio_min ?? null,
    ejercicioMeta: r.ejercicio_meta ?? null,
    dePie: r.de_pie ?? null,
    dePieMeta: r.de_pie_meta ?? null,
    entrenos: r.entrenos ?? null,
    recuperacion: r.recuperacion ?? null,
  }));
}

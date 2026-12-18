// Nube compartida (Supabase) para comparar el progreso en pareja.
// Solo sube un resumen por día; las comidas, fotos y notas se quedan en el teléfono.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { ResumenDia } from './estadisticas';
import type { Alimento, PlanSemanal } from './types';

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
  /** Categorías que esa persona comparte. */
  comparte?: string[];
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
export async function guardarMiPerfil(nombre: string, comparte?: string[]): Promise<PerfilNube> {
  const c = cliente();
  const { data: u } = await c.auth.getUser();
  if (!u.user) throw new Error('Sin sesión');
  const { data: existente, error: e1 } = await c.from('perfiles').select('id,nombre,codigo,pareja_id,comparte').eq('id', u.user.id).maybeSingle();
  error(e1);
  if (!existente) {
    const { data, error: e2 } = await c.from('perfiles').insert({ id: u.user.id, nombre }).select('id,nombre,codigo,pareja_id,comparte').single();
    error(e2);
    return data as PerfilNube;
  }
  if ((nombre && nombre !== existente.nombre) || comparte) {
    const cambio: Record<string, unknown> = { nombre: nombre || existente.nombre, actualizado: new Date().toISOString() };
    if (comparte) cambio.comparte = comparte;
    const { error: e3 } = await c.from('perfiles').update(cambio).eq('id', u.user.id);
    error(e3);
  }
  return { ...(existente as PerfilNube), nombre: nombre || existente.nombre };
}

export async function perfilPareja(id: string): Promise<PerfilNube | null> {
  const { data, error: e } = await cliente().from('perfiles').select('id,nombre,codigo,pareja_id,comparte').eq('id', id).maybeSingle();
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
    registro: d.registro ?? null,
    mision_min: d.misionMin ?? null,
    ciclo_fase: d.cicloFase ?? null,
    ciclo_dias_regla: d.cicloDiasRegla ?? null,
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
    registro: r.registro ?? null,
    misionMin: r.mision_min ?? null,
    cicloFase: r.ciclo_fase ?? null,
    cicloDiasRegla: r.ciclo_dias_regla ?? null,
  }));
}

// ── Compartido entre la pareja ───────────────────────────────


export async function miPerfil(): Promise<PerfilNube | null> {
  const s = await sesionActual();
  if (!s) return null;
  return perfilPareja(s.user.id);
}

/** Sube los alimentos propios (para que la pareja los vea) y trae los de la pareja. */
export async function sincronizarAlimentos(yo: string, mios: Alimento[]): Promise<Alimento[]> {
  const c = cliente();
  const propios = mios.filter(a => !a.dePareja);
  if (propios.length) {
    const { error: e } = await c
      .from('alimentos_compartidos')
      .upsert(propios.map(a => ({ id: a.id, usuario_id: yo, datos: a, actualizado: new Date().toISOString() })));
    error(e);
  }
  const { data, error: e2 } = await c.from('alimentos_compartidos').select('id,datos').neq('usuario_id', yo);
  error(e2);
  return (data ?? []).map(r => ({ ...(r.datos as Alimento), id: `p-${r.id}`, dePareja: true }));
}

export interface ComidaCompartida {
  id: string;
  fecha: string;
  hora: number;
  alimentos: { nombre: string; gramos: number | null; kcal: number; proteina: number; grasa: number; carbos: number }[];
  metaKcalDe: number | null;
}

export async function compartirComida(c: ComidaCompartida & { de: string; para: string }) {
  const { error: e } = await cliente()
    .from('comidas_compartidas')
    .insert({ id: c.id, de: c.de, para: c.para, fecha: c.fecha, hora: c.hora, alimentos: c.alimentos, meta_kcal_de: c.metaKcalDe });
  error(e);
}

/** Comidas que la pareja compartió conmigo en los últimos días. */
export async function comidasParaMi(yo: string, desde: string): Promise<ComidaCompartida[]> {
  const { data, error: e } = await cliente().from('comidas_compartidas').select('*').eq('para', yo).gte('fecha', desde).order('creado');
  error(e);
  return (data ?? []).map(r => ({ id: r.id, fecha: r.fecha, hora: r.hora, alimentos: r.alimentos, metaKcalDe: r.meta_kcal_de }));
}

export async function mandarAnimo(de: string, para: string, tipo: string) {
  const { error: e } = await cliente().from('animos').insert({ de, para, tipo });
  error(e);
}

export async function animosRecibidos(yo: string, desde: string): Promise<{ id: number; tipo: string; creado: string }[]> {
  const { data, error: e } = await cliente().from('animos').select('id,tipo,creado').eq('para', yo).gte('creado', desde).order('creado', { ascending: false });
  error(e);
  return data ?? [];
}

const clavePareja = (a: string, b: string | null) => (b ? [a, b].sort().join('+') : a);

export async function guardarPlan(yo: string, pareja: string | null, plan: PlanSemanal) {
  const { error: e } = await cliente()
    .from('planes')
    .upsert({ pareja: clavePareja(yo, pareja), semana: plan.semana, datos: plan, actualizado: new Date().toISOString() });
  error(e);
}

export async function leerPlan(yo: string, pareja: string | null, semana: string): Promise<PlanSemanal | null> {
  const { data, error: e } = await cliente().from('planes').select('datos').eq('pareja', clavePareja(yo, pareja)).eq('semana', semana).maybeSingle();
  error(e);
  return (data?.datos as PlanSemanal) ?? null;
}

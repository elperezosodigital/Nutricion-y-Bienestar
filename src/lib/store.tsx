import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { nuevoId } from './fechas';
import type { Consejos } from './ia';
import { AVISOS_INICIALES, type AjustesAvisos } from './avisosTipos';
import type { Compartir } from './privacidad';
import { fijarUnidadPrincipal, type UnidadPeso } from './unidades';
import type { AjustesCiclo, DiaCiclo, Alimento, Ayuno, Favorito, Pausa, PlanSemanal, Checkin, DiaFitness, DiaSalud, Ejercicio, EjercicioRutina, EjercicioSesion, SerieHecha, Entrada, EntrenoReloj, Medida, Perfil, PerfilGym, Pesaje, Rutina, Sesion } from './types';

const CLAVE = 'nutriduo:v1';

export interface Datos {
  perfil: Perfil;
  entradas: Entrada[];
  pesajes: Pesaje[];
  misAlimentos: Alimento[];
  /** Datos de Apple Salud por día (AAAA-MM-DD). */
  salud: Record<string, DiaSalud>;
  ajustes: Ajustes;
  /** Historial de check-ins semanales (más viejo primero). */
  checkins: Checkin[];
  /** Días que no cuentan para calcular el gasto (registro incompleto). */
  diasExcluidos: string[];
  medidas: Medida[];
  /** Nota libre por día (AAAA-MM-DD). */
  notas: Record<string, string>;
  /** Comidas del reloj que se borraron en el iPhone, para no volver a importarlas. */
  relojBorrados: string[];
  /** Ejercicios creados por el usuario (los de la biblioteca base están en ejercicios.ts). */
  misEjercicios: Ejercicio[];
  rutinas: Rutina[];
  /** Entrenamientos de gym terminados. */
  sesiones: Sesion[];
  /** Entrenamiento de gym en curso, si hay uno. */
  sesionActiva: Sesion | null;
  /** Entrenamientos copiados de Fitness / Apple Watch. */
  entrenosReloj: EntrenoReloj[];
  /** Anillos y métricas de Fitness por día (AAAA-MM-DD), hasta ~400 días. */
  fitness: Record<string, DiaFitness>;
  favoritos: Favorito[];
  /** Agua por día, en ml. */
  agua: Record<string, number>;
  ayuno: Ayuno;
  plan: PlanSemanal | null;
  /** Nota fija por ejercicio y por lugar: notasEjercicio[ejercicioId][gymId]. */
  notasEjercicio: Record<string, Record<string, string>>;
  /** "¿Cómo me siento?" de 1 (mal) a 5 (excelente), por día. */
  sensaciones: Record<string, number>;
  /** Hábitos marcados a mano por día (estrés, siesta, pantallas…). */
  habitos: Record<string, string[]>;
  pausa: Pausa | null;
  /** Pausas terminadas (protegen la racha de esos días). */
  pausas: Pausa[];
  /** Días de la racha de pareja salvados con un protector. */
  protectoresUsados: string[];
  /** Comidas compartidas por la pareja que ya se agregaron o descartaron. */
  compartidasVistas: string[];
  /** Ciclo menstrual por día (privado salvo que se elija compartir la fase). */
  ciclo: Record<string, DiaCiclo>;
}

/** Secciones del Panel que se pueden ordenar y ocultar. */
export const SECCIONES_PANEL = {
  nutricion: 'Nutrición diaria',
  analisis: 'Gasto y tendencia de peso',
  salud: 'Salud y actividad',
  semana: 'Calorías de la semana',
  habitos: 'Hábitos',
  medidas: 'Medidas',
  ejercicio: 'Ejercicio',
  anillos: 'Anillos de actividad',
  recuperacion: 'Recuperación',
  ciclo: 'Ciclo menstrual',
  agua: 'Agua y ayuno',
} as const;
export type SeccionPanel = keyof typeof SECCIONES_PANEL;

export interface Ajustes {
  /** Leer Apple Salud (Fitness, Sueño, báscula). */
  saludActiva: boolean;
  /** Guardar en Salud las calorías y macros registradas. */
  escribirComidas: boolean;
  /** Día del check-in semanal: 0 domingo … 6 sábado. */
  diaCheckin: number;
  /** Orden y visibilidad de las secciones del Panel. */
  panel: { clave: SeccionPanel; visible: boolean }[];
  /** Guardar en Salud cada sesión de gym como entrenamiento de pesas. */
  guardarEntrenosEnSalud: boolean;
  /** Subir o bajar la meta del día según el entreno. */
  metaSegunEntreno: boolean;
  /** Lugares de entreno con su equipo disponible. */
  gyms: PerfilGym[];
  /** Último lugar elegido al empezar una rutina. */
  gymActual: string;
  /** Versión de la lista de permisos de Salud que ya se pidió. */
  permisosSalud?: number;
  /** Qué trajo la última lectura de Apple Salud, para mostrar si algo no llega. */
  lecturaSalud?: LecturaSalud;
  /** Notificaciones: cuáles y a qué hora. */
  avisos: AjustesAvisos;
  /** Ya se pidió el permiso de notificaciones una vez. */
  avisosPedidos: boolean;
  /** Meta de agua por día, en ml. */
  metaAguaMl: number;
  /** Cada cuántos kg hay una meta parcial de peso. */
  pasoMetaParcialKg: number;
  /** Últimos consejos del entrenador con IA. */
  ultimoConsejo: (Consejos & { fecha: string }) | null;
  /** Qué comparte con la pareja (todo empieza privado). */
  compartir: Compartir;
  /** Unidad en la que se escribe y que se muestra primero. */
  unidadPeso: UnidadPeso;
  /** Copia de seguridad automática de este teléfono en el iCloud de quien lo usa. */
  respaldoICloud: boolean;
  /** Copia también en el server de la casa. Empieza apagada: cada persona decide. */
  respaldoServer: boolean;
  /** Identificador al azar de esta persona en el server de la casa. */
  idRespaldo: string;
  /** Fecha y hora ISO de la última copia hecha en cada destino. */
  ultimoRespaldo: { icloud?: string; server?: string };
  /** Seguimiento del ciclo menstrual. */
  ciclo: AjustesCiclo;
  /** Hay una pareja unida en la nube (para preguntar qué compartir). */
  parejaUnida: boolean;
}

export const PERFIL_INICIAL: Perfil = {
  nombre: '',
  sexo: 'hombre',
  edad: 35,
  alturaCm: 170,
  actividad: 'ligera',
  objetivo: 'bajar',
  ritmoPct: 0.5,
  pesoMetaKg: null,
  dieta: 'balanceada',
  proteina: 'alta',
};

const VACIO: Datos = {
  perfil: PERFIL_INICIAL,
  entradas: [],
  pesajes: [],
  misAlimentos: [],
  salud: {},
  ajustes: {
    saludActiva: false,
    escribirComidas: false,
    diaCheckin: 1,
    panel: (Object.keys(SECCIONES_PANEL) as SeccionPanel[]).map(clave => ({ clave, visible: true })),
    guardarEntrenosEnSalud: false,
    metaSegunEntreno: true,
    gyms: [
      { id: 'mi-gym', nombre: 'Mi gym', equipos: ['barra', 'mancuernas', 'maquina', 'polea', 'pesoCorporal', 'kettlebell', 'banda', 'cardio'], sinMaquinas: [] },
      { id: 'viaje', nombre: 'Viajando', equipos: ['mancuernas', 'pesoCorporal', 'banda', 'cardio'], sinMaquinas: [], viaje: true },
    ],
    gymActual: 'mi-gym',
    avisos: AVISOS_INICIALES,
    avisosPedidos: false,
    ultimoConsejo: null,
    metaAguaMl: 2500,
    pasoMetaParcialKg: 2,
    compartir: {},
    unidadPeso: 'kg',
    respaldoICloud: true,
    respaldoServer: false,
    idRespaldo: '',
    ultimoRespaldo: {},
    parejaUnida: false,
    ciclo: { activo: false, duracionCiclo: 28, duracionRegla: 5 },
  },
  checkins: [],
  diasExcluidos: [],
  medidas: [],
  notas: {},
  relojBorrados: [],
  misEjercicios: [],
  rutinas: [],
  sesiones: [],
  sesionActiva: null,
  entrenosReloj: [],
  fitness: {},
  favoritos: [],
  agua: {},
  ayuno: { inicio: null, metaHoras: 14, historial: [] },
  plan: null,
  notasEjercicio: {},
  sensaciones: {},
  habitos: {},
  pausa: null,
  pausas: [],
  protectoresUsados: [],
  compartidasVistas: [],
  ciclo: {},
};

interface Acciones {
  listo: boolean;
  datos: Datos;
  /** Cambio general sobre los datos, para funciones chicas que no necesitan acción propia. */
  actualizar: (cambio: (d: Datos) => Datos) => void;
  guardarPerfil: (p: Perfil) => void;
  agregarEntrada: (e: Omit<Entrada, 'id'>) => void;
  borrarEntrada: (id: string) => void;
  guardarPesaje: (p: Pesaje) => void;
  borrarPesaje: (fecha: string) => void;
  guardarAlimento: (a: Omit<Alimento, 'id' | 'propio'>) => Alimento;
  borrarAlimento: (id: string) => void;
  borrarTodo: () => void;
  guardarAjustes: (a: Partial<Ajustes>) => void;
  guardarDiasSalud: (dias: Record<string, DiaSalud>) => void;
  /** Agrega pesajes de Salud sin pisar los que se anotaron a mano. */
  importarPesajes: (p: Pesaje[]) => void;
  guardarCheckin: (c: Checkin) => void;
  borrarCheckin: (fecha: string) => void;
  alternarDiaExcluido: (fecha: string) => void;
  guardarMedida: (m: Medida) => void;
  borrarMedida: (fecha: string) => void;
  guardarNota: (fecha: string, texto: string) => void;
  /** Agrega comidas del Apple Watch que todavía no estén en el registro. */
  importarComidasReloj: (e: Omit<Entrada, 'id'>[]) => void;
  guardarEjercicio: (e: Omit<Ejercicio, 'id' | 'propio'>) => Ejercicio;
  /** Crea o reemplaza una rutina. */
  guardarRutina: (r: Rutina) => void;
  borrarRutina: (id: string) => void;
  /** Empieza un entrenamiento, vacío o desde una rutina. */
  empezarSesion: (rutina: Rutina | null, plan: (er: EjercicioRutina) => { series: SerieHecha[]; sugerencia?: string }, lugar?: string) => void;
  cambiarSesionActiva: (cambio: (s: Sesion) => Sesion) => void;
  /** Guarda la sesión (ya cerrada con cerrarSesion) y deja de estar en curso. */
  terminarSesion: (terminada: Sesion) => void;
  descartarSesion: () => void;
  guardarSesion: (s: Sesion) => void;
  borrarSesion: (id: string) => void;
  /** Agrega o actualiza entrenamientos de Fitness por su id de Salud. */
  importarEntrenosReloj: (lista: EntrenoReloj[]) => void;
  guardarFitness: (dias: Record<string, DiaFitness>) => void;
}

const Contexto = createContext<Acciones | null>(null);

/** Completa datos guardados (o de una copia de seguridad) con lo que agregaron versiones nuevas. */
export interface LecturaSalud {
  cuando: string;
  pasosHoy: number | null;
  suenoAnocheMin: number | null;
  diasConPasos: number;
  nochesConSueno: number;
  entrenos: number;
  anillosDias: number;
  pesajes: number;
  /** Partes que fallaron al leer (por ejemplo "sueño"). */
  fallas: string[];
}

export function normalizarDatos(guardado: Partial<Datos>): Datos {
  const ajustes = { ...VACIO.ajustes, ...guardado.ajustes };
  // Secciones nuevas del Panel que no estaban guardadas, al final.
  const faltan = VACIO.ajustes.panel.filter(p => !ajustes.panel.some(x => x.clave === p.clave));
  ajustes.panel = [...ajustes.panel.filter(p => p.clave in SECCIONES_PANEL), ...faltan];
  ajustes.ciclo = { ...VACIO.ajustes.ciclo, ...ajustes.ciclo };
  return { ...VACIO, ...guardado, ajustes };
}

export function ProveedorDatos({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState<Datos>(VACIO);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then(texto => {
        if (texto) setDatos(normalizarDatos(JSON.parse(texto) as Partial<Datos>));
      })
      .finally(() => setListo(true));
  }, []);

  fijarUnidadPrincipal(datos.ajustes.unidadPeso);

  useEffect(() => {
    if (listo) AsyncStorage.setItem(CLAVE, JSON.stringify(datos));
  }, [datos, listo]);

  const guardarPerfil = useCallback((perfil: Perfil) => setDatos(d => ({ ...d, perfil })), []);

  const agregarEntrada = useCallback(
    (e: Omit<Entrada, 'id'>) => setDatos(d => ({ ...d, entradas: [...d.entradas, { ...e, id: nuevoId() }] })),
    [],
  );

  const borrarEntrada = useCallback(
    (id: string) =>
      setDatos(d => {
        const origen = d.entradas.find(e => e.id === id)?.origenId;
        return { ...d, entradas: d.entradas.filter(e => e.id !== id), relojBorrados: origen ? [...d.relojBorrados, origen].slice(-200) : d.relojBorrados };
      }),
    [],
  );

  const guardarPesaje = useCallback(
    (p: Pesaje) =>
      setDatos(d => ({ ...d, pesajes: [...d.pesajes.filter(x => x.fecha !== p.fecha), p] })),
    [],
  );

  const borrarPesaje = useCallback(
    (fecha: string) => setDatos(d => ({ ...d, pesajes: d.pesajes.filter(x => x.fecha !== fecha) })),
    [],
  );

  const guardarAlimento = useCallback((a: Omit<Alimento, 'id' | 'propio'>) => {
    const nuevo: Alimento = { ...a, id: nuevoId(), propio: true };
    setDatos(d => ({ ...d, misAlimentos: [...d.misAlimentos, nuevo] }));
    return nuevo;
  }, []);

  const borrarAlimento = useCallback(
    (id: string) => setDatos(d => ({ ...d, misAlimentos: d.misAlimentos.filter(a => a.id !== id) })),
    [],
  );

  const borrarTodo = useCallback(() => setDatos(VACIO), []);

  const actualizar = useCallback((cambio: (d: Datos) => Datos) => setDatos(d => cambio(d)), []);

  const guardarAjustes = useCallback(
    (a: Partial<Ajustes>) => setDatos(d => ({ ...d, ajustes: { ...d.ajustes, ...a } })),
    [],
  );

  const guardarDiasSalud = useCallback(
    (dias: Record<string, DiaSalud>) => setDatos(d => ({ ...d, salud: { ...d.salud, ...dias } })),
    [],
  );

  const importarPesajes = useCallback(
    (nuevos: Pesaje[]) =>
      setDatos(d => {
        const manuales = new Set(d.pesajes.filter(p => p.origen !== 'salud').map(p => p.fecha));
        const deSalud = new Map(nuevos.filter(p => !manuales.has(p.fecha)).map(p => [p.fecha, p]));
        const resto = d.pesajes.filter(p => !deSalud.has(p.fecha));
        return { ...d, pesajes: [...resto, ...deSalud.values()] };
      }),
    [],
  );

  const guardarCheckin = useCallback(
    (c: Checkin) =>
      setDatos(d => ({ ...d, checkins: [...d.checkins.filter(x => x.fecha !== c.fecha), c].sort((a, b) => a.fecha.localeCompare(b.fecha)) })),
    [],
  );

  const borrarCheckin = useCallback(
    (fecha: string) => setDatos(d => ({ ...d, checkins: d.checkins.filter(x => x.fecha !== fecha) })),
    [],
  );

  const alternarDiaExcluido = useCallback(
    (fecha: string) =>
      setDatos(d => ({
        ...d,
        diasExcluidos: d.diasExcluidos.includes(fecha) ? d.diasExcluidos.filter(f => f !== fecha) : [...d.diasExcluidos, fecha],
      })),
    [],
  );

  const guardarMedida = useCallback(
    (m: Medida) =>
      setDatos(d => ({ ...d, medidas: [...d.medidas.filter(x => x.fecha !== m.fecha), m].sort((a, b) => a.fecha.localeCompare(b.fecha)) })),
    [],
  );

  const borrarMedida = useCallback(
    (fecha: string) => setDatos(d => ({ ...d, medidas: d.medidas.filter(x => x.fecha !== fecha) })),
    [],
  );

  const guardarNota = useCallback(
    (fecha: string, texto: string) =>
      setDatos(d => {
        const notas = { ...d.notas };
        if (texto.trim()) notas[fecha] = texto;
        else delete notas[fecha];
        return { ...d, notas };
      }),
    [],
  );

  const importarComidasReloj = useCallback(
    (nuevas: Omit<Entrada, 'id'>[]) =>
      setDatos(d => {
        const ya = new Set([...d.entradas.map(e => e.origenId).filter(Boolean), ...d.relojBorrados]);
        const faltan = nuevas.filter(e => e.origenId && !ya.has(e.origenId));
        return faltan.length ? { ...d, entradas: [...d.entradas, ...faltan.map(e => ({ ...e, id: nuevoId() }))] } : d;
      }),
    [],
  );

  const guardarEjercicio = useCallback((e: Omit<Ejercicio, 'id' | 'propio'>) => {
    const nuevo: Ejercicio = { ...e, id: `propio-${nuevoId()}`, propio: true };
    setDatos(d => ({ ...d, misEjercicios: [...d.misEjercicios, nuevo] }));
    return nuevo;
  }, []);

  const guardarRutina = useCallback(
    (r: Rutina) => setDatos(d => ({ ...d, rutinas: d.rutinas.some(x => x.id === r.id) ? d.rutinas.map(x => (x.id === r.id ? r : x)) : [...d.rutinas, r] })),
    [],
  );

  const borrarRutina = useCallback((id: string) => setDatos(d => ({ ...d, rutinas: d.rutinas.filter(x => x.id !== id) })), []);

  const empezarSesion = useCallback((rutina: Rutina | null, plan: (er: EjercicioRutina) => { series: SerieHecha[]; sugerencia?: string }, lugar?: string) => {
    const ahora = new Date();
    const fecha = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
    const ejercicios: EjercicioSesion[] = (rutina?.ejercicios ?? []).map(er => ({ ejercicioId: er.ejercicioId, descansoSeg: er.descansoSeg, ...(er.superserie ? { superserie: er.superserie } : {}), ...plan(er) }));
    const nueva: Sesion = { id: nuevoId(), fecha, inicio: ahora.toISOString(), fin: null, nombre: rutina?.nombre ?? 'Entrenamiento libre', rutinaId: rutina?.id ?? null, ejercicios, finDescanso: null, ...(lugar ? { lugar } : {}) };
    setDatos(d => ({ ...d, sesionActiva: nueva }));
  }, []);

  const cambiarSesionActiva = useCallback(
    (cambio: (s: Sesion) => Sesion) => setDatos(d => (d.sesionActiva ? { ...d, sesionActiva: cambio(d.sesionActiva) } : d)),
    [],
  );

  const terminarSesion = useCallback(
    (terminada: Sesion) => setDatos(d => ({ ...d, sesionActiva: null, sesiones: [...d.sesiones.filter(x => x.id !== terminada.id), terminada] })),
    [],
  );

  const descartarSesion = useCallback(() => setDatos(d => ({ ...d, sesionActiva: null })), []);

  const guardarSesion = useCallback(
    (ses: Sesion) => setDatos(d => ({ ...d, sesiones: d.sesiones.map(x => (x.id === ses.id ? ses : x)) })),
    [],
  );

  const borrarSesion = useCallback((id: string) => setDatos(d => ({ ...d, sesiones: d.sesiones.filter(x => x.id !== id) })), []);

  const importarEntrenosReloj = useCallback(
    (lista: EntrenoReloj[]) =>
      setDatos(d => {
        if (!lista.length) return d;
        const porId = new Map(d.entrenosReloj.map(x => [x.id, x]));
        for (const x of lista) porId.set(x.id, x);
        return { ...d, entrenosReloj: [...porId.values()].sort((a, b) => a.inicio.localeCompare(b.inicio)) };
      }),
    [],
  );

  const guardarFitness = useCallback(
    (dias: Record<string, DiaFitness>) =>
      setDatos(d => {
        const todo = { ...d.fitness, ...dias };
        // Se guardan como máximo 400 días.
        const fechas = Object.keys(todo).sort();
        for (const f of fechas.slice(0, Math.max(0, fechas.length - 400))) delete todo[f];
        return { ...d, fitness: todo };
      }),
    [],
  );

  const valor = useMemo(
    () => ({ listo, datos, actualizar, guardarPerfil, agregarEntrada, borrarEntrada, guardarPesaje, borrarPesaje, guardarAlimento, borrarAlimento, borrarTodo, guardarAjustes, guardarDiasSalud, importarPesajes, guardarCheckin, borrarCheckin, alternarDiaExcluido, guardarMedida, borrarMedida, guardarNota, importarComidasReloj, guardarEjercicio, guardarRutina, borrarRutina, empezarSesion, cambiarSesionActiva, terminarSesion, descartarSesion, guardarSesion, borrarSesion, importarEntrenosReloj, guardarFitness }),
    [listo, datos, actualizar, guardarPerfil, agregarEntrada, borrarEntrada, guardarPesaje, borrarPesaje, guardarAlimento, borrarAlimento, borrarTodo, guardarAjustes, guardarDiasSalud, importarPesajes, guardarCheckin, borrarCheckin, alternarDiaExcluido, guardarMedida, borrarMedida, guardarNota, importarComidasReloj, guardarEjercicio, guardarRutina, borrarRutina, empezarSesion, cambiarSesionActiva, terminarSesion, descartarSesion, guardarSesion, borrarSesion, importarEntrenosReloj, guardarFitness],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useDatos(): Acciones {
  const c = useContext(Contexto);
  if (!c) throw new Error('useDatos debe usarse dentro de ProveedorDatos');
  return c;
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { nuevoId } from './fechas';
import type { Alimento, Checkin, DiaSalud, Entrada, Medida, Perfil, Pesaje } from './types';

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
}

/** Secciones del Panel que se pueden ordenar y ocultar. */
export const SECCIONES_PANEL = {
  nutricion: 'Nutrición diaria',
  analisis: 'Gasto y tendencia de peso',
  salud: 'Salud y actividad',
  semana: 'Calorías de la semana',
  habitos: 'Hábitos',
  medidas: 'Medidas',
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
  },
  checkins: [],
  diasExcluidos: [],
  medidas: [],
  notas: {},
  relojBorrados: [],
};

interface Acciones {
  listo: boolean;
  datos: Datos;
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
}

const Contexto = createContext<Acciones | null>(null);

export function ProveedorDatos({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState<Datos>(VACIO);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then(texto => {
        if (texto) {
          const guardado = JSON.parse(texto) as Partial<Datos>;
          const ajustes = { ...VACIO.ajustes, ...guardado.ajustes };
          // Secciones nuevas del Panel que no estaban guardadas, al final.
          const faltan = VACIO.ajustes.panel.filter(p => !ajustes.panel.some(x => x.clave === p.clave));
          ajustes.panel = [...ajustes.panel.filter(p => p.clave in SECCIONES_PANEL), ...faltan];
          setDatos({ ...VACIO, ...guardado, ajustes });
        }
      })
      .finally(() => setListo(true));
  }, []);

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

  const valor = useMemo(
    () => ({ listo, datos, guardarPerfil, agregarEntrada, borrarEntrada, guardarPesaje, borrarPesaje, guardarAlimento, borrarAlimento, borrarTodo, guardarAjustes, guardarDiasSalud, importarPesajes, guardarCheckin, borrarCheckin, alternarDiaExcluido, guardarMedida, borrarMedida, guardarNota, importarComidasReloj }),
    [listo, datos, guardarPerfil, agregarEntrada, borrarEntrada, guardarPesaje, borrarPesaje, guardarAlimento, borrarAlimento, borrarTodo, guardarAjustes, guardarDiasSalud, importarPesajes, guardarCheckin, borrarCheckin, alternarDiaExcluido, guardarMedida, borrarMedida, guardarNota, importarComidasReloj],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useDatos(): Acciones {
  const c = useContext(Contexto);
  if (!c) throw new Error('useDatos debe usarse dentro de ProveedorDatos');
  return c;
}

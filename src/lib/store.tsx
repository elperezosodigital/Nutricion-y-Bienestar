import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { nuevoId } from './fechas';
import type { Alimento, Entrada, Perfil, Pesaje } from './types';

const CLAVE = 'nutriduo:v1';

export interface Datos {
  perfil: Perfil;
  entradas: Entrada[];
  pesajes: Pesaje[];
  misAlimentos: Alimento[];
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

const VACIO: Datos = { perfil: PERFIL_INICIAL, entradas: [], pesajes: [], misAlimentos: [] };

interface Acciones {
  listo: boolean;
  datos: Datos;
  guardarPerfil: (p: Perfil) => void;
  agregarEntrada: (e: Omit<Entrada, 'id'>) => void;
  borrarEntrada: (id: string) => void;
  guardarPesaje: (p: Pesaje) => void;
  borrarPesaje: (fecha: string) => void;
  guardarAlimento: (a: Omit<Alimento, 'id' | 'propio'>) => Alimento;
  borrarTodo: () => void;
}

const Contexto = createContext<Acciones | null>(null);

export function ProveedorDatos({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState<Datos>(VACIO);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then(texto => {
        if (texto) setDatos({ ...VACIO, ...(JSON.parse(texto) as Partial<Datos>) });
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
    (id: string) => setDatos(d => ({ ...d, entradas: d.entradas.filter(e => e.id !== id) })),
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

  const borrarTodo = useCallback(() => setDatos(VACIO), []);

  const valor = useMemo(
    () => ({ listo, datos, guardarPerfil, agregarEntrada, borrarEntrada, guardarPesaje, borrarPesaje, guardarAlimento, borrarTodo }),
    [listo, datos, guardarPerfil, agregarEntrada, borrarEntrada, guardarPesaje, borrarPesaje, guardarAlimento, borrarTodo],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useDatos(): Acciones {
  const c = useContext(Contexto);
  if (!c) throw new Error('useDatos debe usarse dentro de ProveedorDatos');
  return c;
}

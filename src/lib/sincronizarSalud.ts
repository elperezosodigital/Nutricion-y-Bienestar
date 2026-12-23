import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';

import { hoy, sumarDias } from './fechas';
import { salud } from './salud';
import { useDatos } from './store';
import type { DiaSalud } from './types';

/** Subir este número cuando la app pida tipos nuevos de Salud: se vuelve a pedir permiso a quien ya la tenía conectada. */
export const PERMISOS_SALUD = 3;

/** Días de Salud que se vuelven a leer cada vez que se abre la app. */
const DIAS_RECIENTES = 14;

/**
 * Lee Apple Salud al abrir la app y cada vez que vuelve al frente:
 * los últimos 14 días de pasos, calorías, sueño y entrenamientos,
 * y los pesajes de los últimos 90 días (báscula Wyze u otra).
 */
export function useSincronizarSalud() {
  const { listo, datos, guardarAjustes, guardarDiasSalud, importarPesajes, importarComidasReloj, importarEntrenosReloj, guardarFitness, actualizar } = useDatos();
  const cicloActivo = datos.perfil.sexo === 'mujer' && datos.ajustes.ciclo.activo;
  // La primera vez se copian 180 días de entrenamientos; después, los últimos 14.
  const diasEntrenos = datos.entrenosReloj.length ? DIAS_RECIENTES : 180;
  // Anillos y métricas: la primera vez un año (para las tendencias), después 14 días.
  const diasFitness = Object.keys(datos.fitness).length > 30 ? DIAS_RECIENTES : 370;
  const activa = listo && datos.ajustes.saludActiva && salud.disponible();

  const sincronizar = useCallback(async () => {
    if (!activa) return;
    const fallas: string[] = [];
    // Cada parte por su lado: si una falla, las demás igual se guardan.
    const parte = async <T,>(nombre: string, leer: () => Promise<T>): Promise<T | null> => {
      try {
        return await leer();
      } catch {
        fallas.push(nombre);
        return null;
      }
    };
    if ((datos.ajustes.permisosSalud ?? 1) < PERMISOS_SALUD) {
      await parte('permisos', () => salud.pedirPermisos());
      guardarAjustes({ permisosSalud: PERMISOS_SALUD });
    }
    const fechas = Array.from({ length: DIAS_RECIENTES }, (_, i) => sumarDias(hoy(), -i));
    const dias = await Promise.all(fechas.map(f => parte('actividad y sueño', () => salud.leerDia(f))));
    const mapa: Record<string, DiaSalud> = {};
    fechas.forEach((f, i) => {
      const d = dias[i];
      if (d) mapa[f] = d;
    });
    guardarDiasSalud(mapa);
    const pesajes = await parte('peso', () => salud.leerPesajes(sumarDias(hoy(), -90)));
    if (pesajes) importarPesajes(pesajes);
    const comidas = await parte('comidas del reloj', () => salud.leerComidasReloj(sumarDias(hoy(), -7)));
    if (comidas) importarComidasReloj(comidas);
    const entrenos = await parte('entrenamientos', () => salud.leerEntrenosReloj(sumarDias(hoy(), -diasEntrenos)));
    if (entrenos) importarEntrenosReloj(entrenos);
    const fitness = await parte('anillos y pasos', () => salud.leerFitness(sumarDias(hoy(), -diasFitness)));
    if (fitness) guardarFitness(fitness);
    if (cicloActivo) {
      const deSalud = await parte('ciclo', () => salud.leerRegla(sumarDias(hoy(), -400)));
      if (deSalud)
        actualizar(d => {
          const ciclo = { ...d.ciclo };
          let cambio = false;
          for (const [f, flujo] of Object.entries(deSalud)) {
            const ya = ciclo[f];
            if (ya && !ya.deSalud) continue; // lo que ella anotó en la app manda
            if (ya?.flujo === flujo) continue;
            ciclo[f] = { flujo, sintomas: ya?.sintomas ?? [], deSalud: true };
            cambio = true;
          }
          return cambio ? { ...d, ciclo } : d;
        });
    }
    const hoyF = hoy();
    const pasosHoy = fitness?.[hoyF]?.pasos ?? mapa[hoyF]?.pasos ?? null;
    guardarAjustes({
      lecturaSalud: {
        cuando: new Date().toISOString(),
        pasosHoy,
        suenoAnocheMin: mapa[hoyF]?.sueno?.total ?? null,
        diasConPasos: Object.values(mapa).filter(d => (d.pasos ?? 0) > 0).length,
        nochesConSueno: Object.values(mapa).filter(d => (d.sueno?.total ?? 0) > 0).length,
        entrenos: Object.values(mapa).reduce((n, d) => n + d.entrenamientos.length, 0),
        anillosDias: fitness ? Object.values(fitness).filter(f => f.mover !== null).length : 0,
        pesajes: pesajes?.length ?? 0,
        fallas: [...new Set(fallas)],
      },
    });
  }, [activa, datos.ajustes.permisosSalud, guardarAjustes, guardarDiasSalud, importarPesajes, importarComidasReloj, importarEntrenosReloj, diasEntrenos, guardarFitness, diasFitness, cicloActivo, actualizar]);

  useEffect(() => {
    sincronizar();
    const sub = AppState.addEventListener('change', estado => {
      if (estado === 'active') sincronizar();
    });
    return () => sub.remove();
  }, [sincronizar]);

  return sincronizar;
}

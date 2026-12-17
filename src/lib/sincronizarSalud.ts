import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';

import { hoy, sumarDias } from './fechas';
import { salud } from './salud';
import { useDatos } from './store';
import type { DiaSalud } from './types';

/** Días de Salud que se vuelven a leer cada vez que se abre la app. */
const DIAS_RECIENTES = 14;

/**
 * Lee Apple Salud al abrir la app y cada vez que vuelve al frente:
 * los últimos 14 días de pasos, calorías, sueño y entrenamientos,
 * y los pesajes de los últimos 90 días (báscula Wyze u otra).
 */
export function useSincronizarSalud() {
  const { listo, datos, guardarDiasSalud, importarPesajes, importarComidasReloj } = useDatos();
  const activa = listo && datos.ajustes.saludActiva && salud.disponible();

  const sincronizar = useCallback(async () => {
    if (!activa) return;
    try {
      const fechas = Array.from({ length: DIAS_RECIENTES }, (_, i) => sumarDias(hoy(), -i));
      const dias = await Promise.all(fechas.map(f => salud.leerDia(f)));
      const mapa: Record<string, DiaSalud> = {};
      fechas.forEach((f, i) => (mapa[f] = dias[i]));
      guardarDiasSalud(mapa);
      importarPesajes(await salud.leerPesajes(sumarDias(hoy(), -90)));
      importarComidasReloj(await salud.leerComidasReloj(sumarDias(hoy(), -7)));
    } catch {
      // Sin permisos o sin datos: la app sigue con lo anotado a mano.
    }
  }, [activa, guardarDiasSalud, importarPesajes, importarComidasReloj]);

  useEffect(() => {
    sincronizar();
    const sub = AppState.addEventListener('change', estado => {
      if (estado === 'active') sincronizar();
    });
    return () => sub.remove();
  }, [sincronizar]);

  return sincronizar;
}

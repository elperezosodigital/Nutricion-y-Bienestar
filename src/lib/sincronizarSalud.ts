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
    try {
      if ((datos.ajustes.permisosSalud ?? 1) < PERMISOS_SALUD) {
        await salud.pedirPermisos();
        guardarAjustes({ permisosSalud: PERMISOS_SALUD });
      }
      const fechas = Array.from({ length: DIAS_RECIENTES }, (_, i) => sumarDias(hoy(), -i));
      const dias = await Promise.all(fechas.map(f => salud.leerDia(f)));
      const mapa: Record<string, DiaSalud> = {};
      fechas.forEach((f, i) => (mapa[f] = dias[i]));
      guardarDiasSalud(mapa);
      importarPesajes(await salud.leerPesajes(sumarDias(hoy(), -90)));
      importarComidasReloj(await salud.leerComidasReloj(sumarDias(hoy(), -7)));
      importarEntrenosReloj(await salud.leerEntrenosReloj(sumarDias(hoy(), -diasEntrenos)));
      guardarFitness(await salud.leerFitness(sumarDias(hoy(), -diasFitness)));
      if (cicloActivo) {
        const deSalud = await salud.leerRegla(sumarDias(hoy(), -400));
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
    } catch {
      // Sin permisos o sin datos: la app sigue con lo anotado a mano.
    }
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

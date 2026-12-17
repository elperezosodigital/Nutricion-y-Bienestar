import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { resumenesDiarios } from './estadisticas';
import { hoy, sumarDias } from './fechas';
import { guardarMiPerfil, nubeDisponible, sesionActual, subirResumenes } from './nube';
import { useDatos } from './store';

/** Sube los resúmenes de los últimos 60 días al abrir la app (como mucho cada 5 minutos). */
export function useSincronizarNube() {
  const { listo, datos } = useDatos();
  const ultima = useRef(0);
  const datosRef = useRef(datos);
  datosRef.current = datos;

  const sincronizar = useCallback(async (forzar = false) => {
    if (!listo || !nubeDisponible()) return;
    if (!forzar && Date.now() - ultima.current < 5 * 60e3) return;
    try {
      const sesion = await sesionActual();
      if (!sesion) return;
      ultima.current = Date.now();
      const d = datosRef.current;
      const perfil = await guardarMiPerfil(d.perfil.nombre);
      await subirResumenes(perfil.id, resumenesDiarios(d, sumarDias(hoy(), -59), hoy()));
    } catch {
      // Sin conexión: se intenta de nuevo la próxima vez.
    }
  }, [listo]);

  useEffect(() => {
    sincronizar();
    const sub = AppState.addEventListener('change', e => {
      if (e === 'active') sincronizar();
    });
    return () => sub.remove();
  }, [sincronizar]);

  return sincronizar;
}

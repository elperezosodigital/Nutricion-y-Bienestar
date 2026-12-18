import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { resumenesDiarios, soloLoCompartido } from './estadisticas';
import { comparte } from './privacidad';
import { hoy, sumarDias } from './fechas';
import { guardarMiPerfil, nubeDisponible, sesionActual, sincronizarAlimentos, subirResumenes } from './nube';
import { useDatos } from './store';

/** Sube los resúmenes de los últimos 60 días al abrir la app (como mucho cada 5 minutos). */
export function useSincronizarNube() {
  const { listo, datos, actualizar } = useDatos();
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
      const lista = Object.entries(d.ajustes.compartir).filter(([, v]) => v).map(([k]) => k);
      const perfil = await guardarMiPerfil(d.perfil.nombre, lista);
      if (!!perfil.pareja_id !== d.ajustes.parejaUnida) actualizar(x => ({ ...x, ajustes: { ...x.ajustes, parejaUnida: !!perfil.pareja_id } }));
      await subirResumenes(perfil.id, soloLoCompartido(d, resumenesDiarios(d, sumarDias(hoy(), -59), hoy())));
      if (perfil.pareja_id && comparte(d.ajustes.compartir, 'alimentos')) {
        const deLaPareja = await sincronizarAlimentos(perfil.id, d.misAlimentos.filter(a => !a.dePareja));
        actualizar(x => ({ ...x, misAlimentos: [...x.misAlimentos.filter(a => !a.dePareja), ...deLaPareja] }));
      }
    } catch {
      // Sin conexión: se intenta de nuevo la próxima vez.
    }
  }, [listo, actualizar]);

  useEffect(() => {
    sincronizar();
    const sub = AppState.addEventListener('change', e => {
      if (e === 'active') sincronizar();
    });
    return () => sub.remove();
  }, [sincronizar]);

  return sincronizar;
}

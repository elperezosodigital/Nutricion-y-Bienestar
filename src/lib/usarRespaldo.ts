import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { hoy } from './fechas';
import { tocaRespaldo } from './respaldo';
import { iCloudDisponible, respaldarEnICloud } from './respaldoICloud';
import { useDatos } from './store';

/** Hace la copia en iCloud una vez por día: al abrir la app y al salir de ella. */
export function useRespaldo() {
  const { listo, datos, guardarAjustes } = useDatos();
  const datosRef = useRef(datos);
  datosRef.current = datos;
  const enCurso = useRef(false);

  const respaldar = useCallback(async () => {
    const d = datosRef.current;
    const fecha = hoy();
    if (enCurso.current || !d.ajustes.respaldoICloud || !tocaRespaldo(d.ajustes.ultimoRespaldo.icloud, fecha)) return;
    // Nada que guardar todavía: no crear copias vacías que pisen una buena.
    if (d.entradas.length === 0 && d.pesajes.length === 0 && d.sesiones.length === 0) return;
    enCurso.current = true;
    try {
      if (!(await iCloudDisponible())) return;
      await respaldarEnICloud(d, fecha);
      guardarAjustes({ ultimoRespaldo: { ...datosRef.current.ajustes.ultimoRespaldo, icloud: new Date().toISOString() } });
    } catch {
      // Se vuelve a intentar la próxima vez que se abra o se cierre la app.
    } finally {
      enCurso.current = false;
    }
  }, [guardarAjustes]);

  useEffect(() => {
    if (!listo || Platform.OS !== 'ios') return;
    const t = setTimeout(respaldar, 5000);
    const sub = AppState.addEventListener('change', estado => {
      if (estado === 'background') respaldar();
    });
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, [listo, respaldar]);
}

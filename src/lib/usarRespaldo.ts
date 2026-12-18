import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { hoy } from './fechas';
import { tocaRespaldo } from './respaldo';
import { iCloudDisponible, respaldarEnICloud } from './respaldoICloud';
import { respaldarEnServer, serverDisponible } from './respaldoServer';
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
    const { ajustes } = d;
    const iCloudToca = ajustes.respaldoICloud && tocaRespaldo(ajustes.ultimoRespaldo.icloud, fecha);
    const serverToca = ajustes.respaldoServer && !!ajustes.idRespaldo && serverDisponible() && tocaRespaldo(ajustes.ultimoRespaldo.server, fecha);
    if (enCurso.current || (!iCloudToca && !serverToca)) return;
    // Nada que guardar todavía: no crear copias vacías que pisen una buena.
    if (d.entradas.length === 0 && d.pesajes.length === 0 && d.sesiones.length === 0) return;
    enCurso.current = true;
    const hechas: { icloud?: string; server?: string } = {};
    // Cada destino por su lado: si uno falla, el otro igual se guarda.
    if (iCloudToca) {
      try {
        if (await iCloudDisponible()) {
          await respaldarEnICloud(d, fecha);
          hechas.icloud = new Date().toISOString();
        }
      } catch {
        // Se vuelve a intentar la próxima vez que se abra o se cierre la app.
      }
    }
    if (serverToca) {
      try {
        await respaldarEnServer(d, ajustes.idRespaldo, fecha);
        hechas.server = new Date().toISOString();
      } catch {
        // Igual: otro intento más tarde.
      }
    }
    if (hechas.icloud || hechas.server) guardarAjustes({ ultimoRespaldo: { ...datosRef.current.ajustes.ultimoRespaldo, ...hechas } });
    enCurso.current = false;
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

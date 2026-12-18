import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { vitalesRaros } from './bienestar';
import { actualizarWidget } from './fueraDeApp';
import { metaDelDia } from './metaEntreno';
import { totalDelDia } from './resumen';
import { hoy } from './fechas';
import { activarRevisionPareja, avisarVitalesRaros, pedirPermisoAvisos, reprogramarAvisos, revisarAnillosPareja } from './notificaciones';
import { useDatos } from './store';

/** Mantiene programadas las notificaciones y abre la pantalla correcta al tocar una. */
export function useAvisos() {
  const { listo, datos, guardarAjustes } = useDatos();
  const datosRef = useRef(datos);
  datosRef.current = datos;
  const { avisos, avisosPedidos, diaCheckin } = datos.ajustes;

  // La primera vez que se abre la app se pide el permiso (una sola vez).
  useEffect(() => {
    if (!listo || avisosPedidos || Platform.OS === 'web') return;
    pedirPermisoAvisos().finally(() => guardarAjustes({ avisosPedidos: true }));
  }, [listo, avisosPedidos, guardarAjustes]);

  // Reprogramar cuando cambian comidas, pesajes o ajustes (agrupado para no hacerlo en cada tecla).
  useEffect(() => {
    if (!listo || Platform.OS === 'web') return;
    const t = setTimeout(() => reprogramarAvisos(datosRef.current).catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, [listo, datos.entradas.length, datos.pesajes.length, avisos, diaCheckin, avisosPedidos]);

  useEffect(() => {
    if (!listo || Platform.OS === 'web') return;
    activarRevisionPareja(avisos.pareja).catch(() => {});
    if (!avisos.pareja) return;
    revisarAnillosPareja().catch(() => {});
    const sub = AppState.addEventListener('change', e => e === 'active' && revisarAnillosPareja().catch(() => {}));
    return () => sub.remove();
  }, [listo, avisos.pareja]);

  // Widget de calorías y proteína que faltan.
  useEffect(() => {
    if (!listo || Platform.OS !== 'ios') return;
    const t = setTimeout(() => {
      const d = datosRef.current;
      const { meta } = metaDelDia(d, hoy());
      const total = totalDelDia(d, hoy());
      actualizarWidget({ kcalMeta: meta.kcal, kcalComidas: total.kcal, protMeta: meta.proteina, protComidas: total.proteina });
    }, 1000);
    return () => clearTimeout(t);
  }, [listo, datos.entradas, datos.checkins.length, datos.perfil]);

  // Señales de la noche fuera de lo normal (cuando llegan los datos del reloj).
  const fitHoy = datos.fitness[hoy()];
  useEffect(() => {
    if (!listo || Platform.OS === 'web') return;
    const r = vitalesRaros(datosRef.current, hoy());
    if (r) avisarVitalesRaros(hoy(), r.mensaje).catch(() => {});
  }, [listo, fitHoy]);

  // Tocar una notificación abre su pantalla.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const abrir = (r: Notifications.NotificationResponse | null) => {
      const ruta = r?.notification.request.content.data?.ruta;
      if (typeof ruta === 'string') router.push(ruta as never);
    };
    setTimeout(() => Notifications.getLastNotificationResponseAsync().then(abrir).catch(() => {}), 600);
    const sub = Notifications.addNotificationResponseReceivedListener(abrir);
    return () => sub.remove();
  }, []);
}

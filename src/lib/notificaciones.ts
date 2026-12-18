import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { AVISOS_INICIALES, type AjustesAvisos } from './avisosTipos';
import { aFecha, hoy, sumarDias } from './fechas';
import { animosRecibidos, nubeDisponible, perfilPareja, resumenesDe, sesionActual } from './nube';
import { ANIMOS } from './pareja';
import type { Ajustes, Datos } from './store';

export { AVISOS_INICIALES, type AjustesAvisos };

const disponibles = Platform.OS !== 'web';

Notifications.setNotificationHandler({
  // Con la app abierta, el fin del descanso ya lo avisa el cronómetro: no se repite arriba.
  handleNotification: async n => {
    const mostrar = n.request.identifier !== 'descanso';
    return { shouldShowBanner: mostrar, shouldShowList: mostrar, shouldPlaySound: mostrar, shouldSetBadge: false };
  },
});

export async function pedirPermisoAvisos(): Promise<boolean> {
  if (!disponibles) return false;
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  if (!actual.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

const hm = (texto: string) => {
  const [h, m] = texto.split(':').map(Number);
  return { hour: h || 0, minute: m || 0 };
};

/** Aviso del fin del descanso; con `fin` null se cancela. */
export async function avisarFinDescanso(fin: number | null, ejercicio: string, activo: boolean) {
  if (!disponibles) return;
  await Notifications.cancelScheduledNotificationAsync('descanso').catch(() => {});
  if (!fin || !activo || fin <= Date.now() + 2000) return;
  await Notifications.scheduleNotificationAsync({
    identifier: 'descanso',
    content: { title: 'Terminó el descanso', body: `Siguiente serie: ${ejercicio}`, sound: true, data: { ruta: '/entrenar' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fin },
  });
}

// Ventanas de cada comida (hora del registro) para saber si ya se anotó.
const VENTANA = { desayuno: [0, 11], almuerzo: [11, 16], cena: [16, 24] } as const;
const NOMBRE = { desayuno: 'el desayuno', almuerzo: 'el almuerzo', cena: 'la cena' } as const;

/**
 * Vuelve a programar los recordatorios de los próximos 7 días.
 * Si hoy ya anotaste esa comida o ya te pesaste, el de hoy no sale.
 */
export async function reprogramarAvisos(d: Datos) {
  if (!disponibles) return;
  const a = d.ajustes.avisos;
  const permiso = await Notifications.getPermissionsAsync();
  if (!permiso.granted) return;
  const programados = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(programados.filter(p => p.identifier !== 'descanso').map(p => Notifications.cancelScheduledNotificationAsync(p.identifier)));

  const ahora = Date.now();
  const h = hoy();
  const pendientes: Promise<string>[] = [];
  const enDia = (fecha: string, hora: string) => {
    const { hour, minute } = hm(hora);
    const x = new Date(`${fecha}T00:00:00`);
    x.setHours(hour, minute, 0, 0);
    return x;
  };
  for (let i = 0; i < 7; i++) {
    const fecha = sumarDias(h, i);
    if (a.comidas) {
      for (const comida of ['desayuno', 'almuerzo', 'cena'] as const) {
        const cuando = enDia(fecha, a[comida]);
        if (cuando.getTime() <= ahora) continue;
        const [desde, hasta] = VENTANA[comida];
        if (d.entradas.some(e => e.fecha === fecha && e.hora >= desde && e.hora < hasta)) continue;
        pendientes.push(
          Notifications.scheduleNotificationAsync({
            identifier: `comida-${fecha}-${comida}`,
            content: { title: `¿Anotaste ${NOMBRE[comida]}?`, body: 'Tomale una foto o buscalo; toma un minuto.', data: { ruta: '/agregar' } },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: cuando },
          }),
        );
      }
    }
    if (a.pesaje) {
      const cuando = enDia(fecha, a.horaPesaje);
      if (cuando.getTime() > ahora && !d.pesajes.some(p => p.fecha === fecha)) {
        pendientes.push(
          Notifications.scheduleNotificationAsync({
            identifier: `pesaje-${fecha}`,
            content: { title: 'Hora de pesarte', body: 'En ayunas y después del baño, para que la tendencia sea más exacta.', data: { ruta: '/pesaje' } },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: cuando },
          }),
        );
      }
    }
  }
  if (a.resumen) {
    pendientes.push(
      Notifications.scheduleNotificationAsync({
        identifier: 'resumen-domingo',
        content: { title: 'Tu resumen de la semana está listo', body: 'Mirá qué mejoró y qué falta para la próxima.', data: { ruta: '/resumen-semanal' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 18, minute: 0 },
      }),
    );
  }
  if (a.checkin) {
    pendientes.push(
      Notifications.scheduleNotificationAsync({
        identifier: 'checkin',
        content: { title: 'Check-in semanal', body: 'Revisá tu gasto y tu meta para esta semana.', data: { ruta: '/checkin' } },
        // En la app 0 es domingo; en iOS el domingo es 1.
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: d.ajustes.diaCheckin + 1, hour: 9, minute: 0 },
      }),
    );
  }
  await Promise.all(pendientes);
}

/** Avisa una sola vez por día cuando dos señales de la noche se salen de lo normal. */
export async function avisarVitalesRaros(fecha: string, mensaje: string) {
  if (!disponibles) return;
  const clave = 'nutriduo:vitales-avisado';
  if ((await AsyncStorage.getItem(clave)) === fecha) return;
  await AsyncStorage.setItem(clave, fecha);
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Tus señales de anoche están fuera de lo normal', body: mensaje, data: { ruta: '/vitales' } },
    trigger: null,
  });
}

// --- Anillos de la pareja, revisados en segundo plano ---

const TAREA_PAREJA = 'nutriduo-pareja';
const CLAVE_AVISADO = 'nutriduo:pareja-avisado';
const CLAVE_ANIMOS = 'nutriduo:animos-vistos';

/** Si la pareja cerró hoy el anillo de Moverse (o los tres), avisa una sola vez por día. */
export async function revisarAnillosPareja(): Promise<void> {
  if (!disponibles || !nubeDisponible()) return;
  const guardado = await AsyncStorage.getItem('nutriduo:v1');
  const ajustes: Partial<Ajustes> | undefined = guardado ? JSON.parse(guardado).ajustes : undefined;
  if (ajustes?.avisos && !ajustes.avisos.pareja) return;
  const sesion = await sesionActual();
  if (!sesion) return;
  const yo = await perfilPareja(sesion.user.id);
  if (!yo?.pareja_id) return;
  const pareja = await perfilPareja(yo.pareja_id);
  const nombreP = pareja?.nombre || 'Tu pareja';
  // Ánimos nuevos
  const vistos = Number((await AsyncStorage.getItem(CLAVE_ANIMOS)) ?? '0');
  const nuevos = (await animosRecibidos(yo.id, aFecha(new Date(Date.now() - 2 * 86400e3)))).filter(a => a.id > vistos);
  if (nuevos.length) {
    await AsyncStorage.setItem(CLAVE_ANIMOS, String(Math.max(...nuevos.map(a => a.id))));
    const a = ANIMOS.find(x => x.tipo === nuevos[0].tipo) ?? ANIMOS[0];
    await Notifications.scheduleNotificationAsync({
      content: { title: `${a.emoji} ${nombreP}: ${a.texto}`, body: 'Te mandó ánimos en NutriDúo.', data: { ruta: '/pareja' } },
      trigger: null,
    });
  }
  const h = aFecha(new Date());
  const [dia] = await resumenesDe(yo.pareja_id, h, h);
  if (!dia?.mover || !dia.moverMeta || dia.mover < dia.moverMeta) return;
  const todos =
    !!dia.ejercicioMeta && (dia.ejercicioMin ?? 0) >= dia.ejercicioMeta && !!dia.dePieMeta && (dia.dePie ?? 0) >= dia.dePieMeta;
  const clave = `${h}-${todos ? 'todos' : 'mover'}`;
  const ya = (await AsyncStorage.getItem(CLAVE_AVISADO)) ?? '';
  if (ya === clave || (ya.startsWith(h) && ya.endsWith('todos'))) return;
  await AsyncStorage.setItem(CLAVE_AVISADO, clave);
  const nombre = pareja?.nombre || 'Tu pareja';
  await Notifications.scheduleNotificationAsync({
    content: {
      title: todos ? `${nombre} cerró los tres anillos 🎉` : `${nombre} cerró su anillo de Moverse`,
      body: 'Mirá cómo van los dos hoy.',
      data: { ruta: '/pareja' },
    },
    trigger: null,
  });
}

if (disponibles) {
  TaskManager.defineTask(TAREA_PAREJA, async () => {
    try {
      await revisarAnillosPareja();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

/** iOS decide cuándo correrla; se pide cada 30 minutos como mínimo. */
export async function activarRevisionPareja(activa: boolean) {
  if (!disponibles) return;
  const registrada = await TaskManager.isTaskRegisteredAsync(TAREA_PAREJA);
  if (activa && !registrada) await BackgroundTask.registerTaskAsync(TAREA_PAREJA, { minimumInterval: 30 });
  if (!activa && registrada) await BackgroundTask.unregisterTaskAsync(TAREA_PAREJA);
}

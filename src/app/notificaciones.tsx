import { useEffect, useState } from 'react';
import { Linking, Platform, ScrollView, Text, View } from 'react-native';
import * as Notifications from 'expo-notifications';

import { Boton, Interruptor, Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import type { AjustesAvisos } from '../lib/avisosTipos';
import { pedirPermisoAvisos } from '../lib/notificaciones';
import { useDatos } from '../lib/store';

const HORAS: Record<'desayuno' | 'almuerzo' | 'cena' | 'horaPesaje', string[]> = {
  horaPesaje: ['06:00', '06:30', '07:00', '07:30', '08:00'],
  desayuno: ['08:00', '08:30', '09:00', '09:30', '10:00'],
  almuerzo: ['12:30', '13:00', '13:30', '14:00', '14:30'],
  cena: ['19:00', '19:30', '20:00', '20:30', '21:00'],
};

const hora12 = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
};

export default function Avisos() {
  const { datos, guardarAjustes } = useDatos();
  const a = datos.ajustes.avisos;
  const [permiso, setPermiso] = useState<boolean | null>(null);
  const cambiar = (c: Partial<AjustesAvisos>) => guardarAjustes({ avisos: { ...a, ...c } });

  useEffect(() => {
    if (Platform.OS === 'web') return setPermiso(false);
    Notifications.getPermissionsAsync().then(p => setPermiso(p.granted));
  }, []);

  const fila = (clave: keyof AjustesAvisos, titulo: string, detalle: string) => (
    <View style={[s.fila, { justifyContent: 'space-between', gap: 12 }]}>
      <View style={{ flex: 1 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>{titulo}</Text>
        <Text style={s.suave}>{detalle}</Text>
      </View>
      <Interruptor value={a[clave] as boolean} onValueChange={v => cambiar({ [clave]: v })} />
    </View>
  );

  const horas = (clave: keyof typeof HORAS, titulo: string) => (
    <View style={{ gap: 6 }}>
      <Text style={s.suave}>{titulo}</Text>
      <View style={[s.fila, { flexWrap: 'wrap' }]}>
        {HORAS[clave].map(h => (
          <Pastilla key={h} texto={hora12(h)} activa={a[clave] === h} alPresionar={() => cambiar({ [clave]: h })} />
        ))}
      </View>
    </View>
  );

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40 }]}>
      {permiso === false ? (
        <Tarjeta estilo={{ gap: 8 }}>
          <Text style={s.texto}>Las notificaciones están apagadas para NutriDúo.</Text>
          <Boton
            texto="Permitir notificaciones"
            alPresionar={async () => {
              const ok = await pedirPermisoAvisos();
              setPermiso(ok);
              if (!ok) Linking.openSettings();
            }}
          />
        </Tarjeta>
      ) : null}

      <TituloSeccion texto="Entreno" />
      <Tarjeta estilo={{ gap: 14 }}>
        {fila('descanso', 'Fin del descanso', 'Te avisa cuando toca la siguiente serie, aunque tengas el teléfono bloqueado.')}
      </Tarjeta>

      <TituloSeccion texto="Recordatorios" />
      <Tarjeta estilo={{ gap: 14 }}>
        {fila('comidas', 'Anotar comidas', 'Solo si todavía no anotaste esa comida.')}
        {a.comidas ? (
          <>
            {horas('desayuno', 'Desayuno')}
            {horas('almuerzo', 'Almuerzo')}
            {horas('cena', 'Cena')}
          </>
        ) : null}
        {fila('pesaje', 'Pesarte', 'Solo si ese día no hay pesaje (también cuenta la báscula Wyze).')}
        {a.pesaje ? horas('horaPesaje', 'Hora') : null}
      </Tarjeta>

      <TituloSeccion texto="Semanal" />
      <Tarjeta estilo={{ gap: 14 }}>
        {fila('resumen', 'Resumen del domingo', 'Domingo a las 6 p. m.')}
        {fila('checkin', 'Check-in semanal', 'El día de tu check-in a las 9 a. m.')}
      </Tarjeta>

      <TituloSeccion texto="Pareja" />
      <Tarjeta estilo={{ gap: 14 }}>
        {fila('pareja', 'Cuando tu pareja cierra sus anillos', 'Moverse o los tres. Llega cuando su app sube el día; iOS decide cada cuánto revisar.')}
      </Tarjeta>
    </ScrollView>
  );
}

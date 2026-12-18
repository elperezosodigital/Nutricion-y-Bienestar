import { Alert, ScrollView, Text, View } from 'react-native';

import { Boton, Interruptor, s, Tarjeta } from '../components/ui';
import { salud } from '../lib/salud';
import { PERMISOS_SALUD, useSincronizarSalud } from '../lib/sincronizarSalud';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

export default function Salud() {
  const { datos, guardarAjustes } = useDatos();
  const sincronizar = useSincronizarSalud();
  const disponible = salud.disponible();
  const { saludActiva, escribirComidas, guardarEntrenosEnSalud } = datos.ajustes;

  const activar = async (valor: boolean) => {
    if (!valor) {
      guardarAjustes({ saludActiva: false });
      return;
    }
    try {
      await salud.pedirPermisos();
      guardarAjustes({ saludActiva: true, permisosSalud: PERMISOS_SALUD });
    } catch {
      Alert.alert('Apple Salud', 'No se pudo pedir el permiso. Revisalo en Ajustes > Salud > Acceso a datos.');
    }
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      {!disponible ? (
        <Tarjeta>
          <Text style={s.texto}>Apple Salud solo está en iPhone y iPad, y necesita la app instalada desde TestFlight (no funciona en Expo Go).</Text>
        </Tarjeta>
      ) : null}

      <Tarjeta estilo={{ gap: 14 }}>
        <View style={s.fila}>
          <View style={{ flex: 1 }}>
            <Text style={[s.texto, { fontWeight: '600' }]}>Leer Apple Salud</Text>
            <Text style={s.suave}>Pasos, calorías y entrenamientos de Fitness, sueño del Apple Watch y peso de la báscula Wyze.</Text>
          </View>
          <Interruptor value={saludActiva} onValueChange={activar} disabled={!disponible} />
        </View>
        <View style={s.fila}>
          <View style={{ flex: 1 }}>
            <Text style={[s.texto, { fontWeight: '600' }]}>Guardar comidas en Salud</Text>
            <Text style={s.suave}>Cada registro suma calorías, proteína, grasa y carbohidratos en Salud.</Text>
          </View>
          <Interruptor value={escribirComidas} onValueChange={v => guardarAjustes({ escribirComidas: v })} disabled={!disponible || !saludActiva} />
        </View>
        <View style={[s.fila, { justifyContent: 'space-between', gap: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[s.texto, { fontWeight: '600' }]}>Meta según el entreno</Text>
            <Text style={s.suave}>Los días con más entreno que tu promedio suben calorías y carbos (y proteína si es de fuerza); los de descanso bajan un poco. En la semana el total queda igual.</Text>
          </View>
          <Interruptor value={datos.ajustes.metaSegunEntreno} onValueChange={v => guardarAjustes({ metaSegunEntreno: v })} />
        </View>
        <View style={[s.fila, { justifyContent: 'space-between', gap: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[s.texto, { fontWeight: '600' }]}>Guardar entrenos de gym en Salud</Text>
            <Text style={s.suave}>Cada sesión terminada aparece en Fitness como entrenamiento de pesas. Dejalo apagado si ya grabás el entreno en el reloj, para no duplicarlo.</Text>
          </View>
          <Interruptor value={guardarEntrenosEnSalud} onValueChange={async v => { if (v) await salud.pedirPermisos().catch(() => false); guardarAjustes({ guardarEntrenosEnSalud: v }); }} disabled={!disponible || !saludActiva} />
        </View>
      </Tarjeta>

      <Tarjeta estilo={{ gap: 8 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Báscula Wyze</Text>
        <Text style={s.suave}>
          En la app de Wyze: Báscula › Ajustes › Apple Salud, y activá Peso y Grasa corporal. Cada pesaje pasa a Salud y de ahí entra solo a esta app. Si ese día anotaste el peso a mano, se respeta el tuyo.
        </Text>
      </Tarjeta>

      <Boton texto="Sincronizar ahora" secundario deshabilitado={!saludActiva} alPresionar={sincronizar} />
      <Text style={[s.suave, { color: colores.textoSuave }]}>
        Se sincroniza solo cada vez que abrís la app: los últimos 14 días de actividad y sueño, y 90 días de pesajes.
      </Text>
    </ScrollView>
  );
}

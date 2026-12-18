import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, Text, View } from 'react-native';

import { Boton, Interruptor, s, Tarjeta } from '../components/ui';
import { fechaLarga, hoy } from '../lib/fechas';
import { fechaDeArchivo } from '../lib/respaldo';
import { copiasEnICloud, iCloudDisponible, leerCopiaICloud, respaldarEnICloud } from '../lib/respaldoICloud';
import { normalizarDatos, useDatos } from '../lib/store';
import { colores } from '../lib/theme';

function cuando(iso?: string): string {
  if (!iso) return 'Todavía no se hizo ninguna copia.';
  const d = new Date(iso);
  return `Última copia: ${fechaLarga(hoy()) === fechaLarga(iso.slice(0, 10)) ? 'hoy' : fechaLarga(iso.slice(0, 10)).toLowerCase()} a las ${d.toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' })}.`;
}

export default function Respaldo() {
  const { datos, guardarAjustes, actualizar } = useDatos();
  const [disponible, setDisponible] = useState<boolean | null>(null);
  const [copias, setCopias] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const cargar = useCallback(async () => {
    const ok = await iCloudDisponible();
    setDisponible(ok);
    if (ok) setCopias(await copiasEnICloud().catch(() => []));
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  const copiarAhora = async () => {
    setOcupado(true);
    setMensaje('');
    try {
      await respaldarEnICloud(datos, hoy());
      guardarAjustes({ ultimoRespaldo: { ...datos.ajustes.ultimoRespaldo, icloud: new Date().toISOString() } });
      setMensaje('Copia guardada en iCloud.');
      await cargar();
    } catch {
      setMensaje('No se pudo guardar. Revisá que iCloud Drive esté activo en Ajustes del iPhone.');
    } finally {
      setOcupado(false);
    }
  };

  const restaurar = (archivo: string) => {
    Alert.alert(
      'Recuperar esta copia',
      `Lo que tiene la app ahora se reemplaza por la copia del ${fechaLarga(fechaDeArchivo(archivo)).toLowerCase()}. Lo que hayas registrado después de esa fecha se pierde.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Recuperar',
          style: 'destructive',
          onPress: async () => {
            setOcupado(true);
            try {
              const r = await leerCopiaICloud(archivo);
              const ultimo = datos.ajustes.ultimoRespaldo;
              actualizar(() => {
                const d = normalizarDatos(r.datos);
                return { ...d, ajustes: { ...d.ajustes, ultimoRespaldo: ultimo } };
              });
              setMensaje('Listo: se recuperó la copia.');
            } catch (e) {
              setMensaje(e instanceof Error ? e.message : 'No se pudo leer la copia.');
            } finally {
              setOcupado(false);
            }
          },
        },
      ],
    );
  };

  if (Platform.OS !== 'ios') {
    return (
      <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
        <Text style={s.suave}>La copia en iCloud funciona en el iPhone.</Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { gap: 12 }]}>
      <Text style={s.suave}>
        Una vez por día la app guarda una copia de tus datos en tu iCloud: comidas, pesajes, entrenos, rutinas, ciclo y ajustes. Solo vos la podés ver y recuperar, por ejemplo si cambiás de teléfono o borrás la app. Se guardan las copias de los últimos 14 días.
      </Text>
      <Tarjeta estilo={{ gap: 10 }}>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          <Text style={[s.texto, { fontWeight: '600' }]}>Copia automática en iCloud</Text>
          <Interruptor value={datos.ajustes.respaldoICloud} onValueChange={v => guardarAjustes({ respaldoICloud: v })} />
        </View>
        <Text style={s.suave}>{cuando(datos.ajustes.ultimoRespaldo.icloud)}</Text>
        {disponible === false ? (
          <Text style={[s.suave, { color: colores.peligro }]}>iCloud no está disponible. En Ajustes del iPhone, tocá tu nombre › iCloud y activá iCloud Drive.</Text>
        ) : null}
        <Boton texto="Hacer una copia ahora" alPresionar={copiarAhora} deshabilitado={ocupado || !disponible} />
        {ocupado ? <ActivityIndicator /> : null}
        {mensaje ? <Text style={s.texto}>{mensaje}</Text> : null}
      </Tarjeta>
      {copias.length ? (
        <Tarjeta estilo={{ gap: 8 }}>
          <Text style={[s.texto, { fontWeight: '600' }]}>Recuperar una copia</Text>
          {copias.map(a => (
            <View key={a} style={[s.fila, { justifyContent: 'space-between' }]}>
              <Text style={s.texto}>{fechaLarga(fechaDeArchivo(a))}</Text>
              <Text style={[s.texto, { color: colores.acento }]} onPress={() => !ocupado && restaurar(a)}>
                Recuperar
              </Text>
            </View>
          ))}
        </Tarjeta>
      ) : null}
      <Text style={s.suave}>Las fotos de progreso no van en la copia: quedan en tu teléfono.</Text>
    </ScrollView>
  );
}

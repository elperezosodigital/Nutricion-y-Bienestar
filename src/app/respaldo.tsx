import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, Text, View } from 'react-native';

import { Boton, Interruptor, s, Tarjeta } from '../components/ui';
import { aFecha, fechaLarga, hoy } from '../lib/fechas';
import { fechaDeArchivo, leerRespaldo, type Respaldo as CopiaNutriduo } from '../lib/respaldo';
import { nuevoIdRespaldo, respaldarEnServer, serverDisponible } from '../lib/respaldoServer';
import { copiasEnICloud, iCloudDisponible, leerCopiaICloud, respaldarEnICloud } from '../lib/respaldoICloud';
import { normalizarDatos, useDatos } from '../lib/store';
import { colores } from '../lib/theme';

function cuando(iso?: string): string {
  if (!iso) return 'Todavía no se hizo ninguna copia.';
  const d = new Date(iso);
  const dia = aFecha(d) === hoy() ? 'hoy' : fechaLarga(aFecha(d)).toLowerCase();
  const hora = d.toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' });
  // "8:31 a. m." ya termina en punto: no agregar otro.
  return `Última copia: ${dia} a las ${hora}${hora.endsWith('.') ? '' : '.'}`;
}

export default function Respaldo() {
  const { datos, guardarAjustes, actualizar } = useDatos();
  const [disponible, setDisponible] = useState<boolean | null>(null);
  const [copias, setCopias] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [mensajeServer, setMensajeServer] = useState('');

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

  const activarServer = (v: boolean) => {
    guardarAjustes(v && !datos.ajustes.idRespaldo ? { respaldoServer: v, idRespaldo: nuevoIdRespaldo() } : { respaldoServer: v });
  };

  const copiarAlServer = async () => {
    setOcupado(true);
    setMensajeServer('');
    try {
      const id = datos.ajustes.idRespaldo || nuevoIdRespaldo();
      await respaldarEnServer(datos, id, hoy());
      guardarAjustes({ idRespaldo: id, ultimoRespaldo: { ...datos.ajustes.ultimoRespaldo, server: new Date().toISOString() } });
      setMensajeServer('Copia enviada al server de la casa.');
    } catch (e) {
      setMensajeServer(e instanceof Error ? `No se pudo enviar: ${e.message}` : 'No se pudo enviar la copia.');
    } finally {
      setOcupado(false);
    }
  };

  /** Reemplaza los datos de la app por los de la copia, después de avisar. */
  const confirmarYAplicar = (cuandoEs: string, obtener: () => Promise<CopiaNutriduo>) => {
    Alert.alert(
      'Recuperar esta copia',
      `Lo que tiene la app ahora se reemplaza por la copia del ${cuandoEs}. Lo que hayas registrado después se pierde.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Recuperar',
          style: 'destructive',
          onPress: async () => {
            setOcupado(true);
            try {
              const r = await obtener();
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

  const restaurar = (archivo: string) =>
    confirmarYAplicar(fechaLarga(fechaDeArchivo(archivo)).toLowerCase(), () => leerCopiaICloud(archivo));

  /** Una copia guardada como archivo (por ejemplo, la del server de la casa pasada al iPhone). */
  const desdeArchivo = async () => {
    setMensaje('');
    const elegido = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'public.json', '*/*'], copyToCacheDirectory: true });
    if (elegido.canceled || !elegido.assets?.[0]) return;
    try {
      const r = leerRespaldo(await new File(elegido.assets[0].uri).text());
      const fecha = new Date(r.creado);
      confirmarYAplicar(isNaN(fecha.getTime()) ? 'archivo elegido' : fechaLarga(r.creado.slice(0, 10)).toLowerCase(), async () => r);
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : 'No se pudo leer ese archivo.');
    }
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
      {serverDisponible() ? (
        <Tarjeta estilo={{ gap: 10 }}>
          <View style={[s.fila, { justifyContent: 'space-between' }]}>
            <Text style={[s.texto, { fontWeight: '600', flex: 1 }]}>Copia también en el server de la casa</Text>
            <Interruptor value={datos.ajustes.respaldoServer} onValueChange={activarServer} />
          </View>
          <Text style={s.suave}>
            Una vez por día manda una copia más a la computadora que queda encendida en la casa. Empieza apagada: lo decide cada uno, porque quien maneja esa computadora puede abrir las copias.
          </Text>
          {datos.ajustes.respaldoServer ? (
            <>
              <Text style={s.suave}>{cuando(datos.ajustes.ultimoRespaldo.server).replace('copia', 'copia al server')}</Text>
              <Boton texto="Mandar una copia ahora" alPresionar={copiarAlServer} deshabilitado={ocupado} secundario />
              {mensajeServer ? <Text style={s.texto}>{mensajeServer}</Text> : null}
            </>
          ) : null}
        </Tarjeta>
      ) : null}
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
      <Boton texto="Recuperar desde un archivo" alPresionar={desdeArchivo} deshabilitado={ocupado} secundario />
      <Text style={s.suave}>Las fotos de progreso no van en la copia: quedan en tu teléfono.</Text>
    </ScrollView>
  );
}

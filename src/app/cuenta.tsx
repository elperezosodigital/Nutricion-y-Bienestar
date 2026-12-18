import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Share, Text, View } from 'react-native';

import { Boton, Campo, s, Tarjeta, TituloSeccion } from '../components/ui';
import { resumenesDiarios, soloLoCompartido } from '../lib/estadisticas';
import { hoy, sumarDias } from '../lib/fechas';
import {
  cerrarSesion,
  enviarCodigo,
  guardarMiPerfil,
  nubeDisponible,
  perfilPareja,
  sesionActual,
  separarPareja,
  subirResumenes,
  unirPareja,
  verificarCodigo,
  type PerfilNube,
} from '../lib/nube';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

export default function Cuenta() {
  const { datos, guardarAjustes } = useDatos();
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [correo, setCorreo] = useState('');
  const [codigoCorreo, setCodigoCorreo] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [yo, setYo] = useState<PerfilNube | null>(null);
  const [pareja, setPareja] = useState<PerfilNube | null>(null);
  const [codigoPareja, setCodigoPareja] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const sesion = await sesionActual();
      if (!sesion) {
        setYo(null);
        return;
      }
      setCorreo(sesion.user.email ?? '');
      const p = await guardarMiPerfil(datos.perfil.nombre);
      setYo(p);
      setPareja(p.pareja_id ? await perfilPareja(p.pareja_id) : null);
      if (!!p.pareja_id !== datos.ajustes.parejaUnida) guardarAjustes({ parejaUnida: !!p.pareja_id });
      await subirResumenes(p.id, soloLoCompartido(datos, resumenesDiarios(datos, sumarDias(hoy(), -59), hoy())));
    } catch (e) {
      Alert.alert('No se pudo conectar', e instanceof Error ? e.message : '');
    } finally {
      setCargando(false);
    }
  }, [datos]);

  useEffect(() => {
    if (nubeDisponible()) cargar();
    else setCargando(false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const intentar = async (accion: () => Promise<void>) => {
    setOcupado(true);
    try {
      await accion();
    } catch (e) {
      Alert.alert('Algo salió mal', e instanceof Error ? e.message : '');
    } finally {
      setOcupado(false);
    }
  };

  if (!nubeDisponible()) {
    return (
      <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
        <Tarjeta>
          <Text style={s.texto}>La nube todavía no está configurada.</Text>
          <Text style={s.suave}>Hace falta poner la dirección y la clave pública de Supabase en la app (ver README).</Text>
        </Tarjeta>
      </ScrollView>
    );
  }

  if (cargando) return <ActivityIndicator style={{ marginTop: 40 }} color={colores.principal} />;

  if (!yo) {
    return (
      <ScrollView style={s.pantalla} contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
        <Text style={s.suave}>
          Con una cuenta, vos y tu pareja pueden comparar su progreso. Todo empieza privado: tu pareja no ve nada hasta que vos elijas qué compartir, y lo podés cambiar cuando quieras. Las comidas, fotos, síntomas y notas nunca salen de tu teléfono.
        </Text>
        <Campo etiqueta="Correo" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={correo} onChangeText={setCorreo} />
        {!enviado ? (
          <Boton texto="Enviarme un código" deshabilitado={ocupado || !correo.includes('@')} alPresionar={() => intentar(async () => { await enviarCodigo(correo); setEnviado(true); })} />
        ) : (
          <>
            <Campo etiqueta="Código del correo" keyboardType="number-pad" value={codigoCorreo} onChangeText={setCodigoCorreo} autoFocus />
            <Boton texto="Entrar" deshabilitado={ocupado || codigoCorreo.trim().length < 6} alPresionar={() => intentar(async () => { await verificarCodigo(correo, codigoCorreo); await cargar(); })} />
            <Boton texto="Volver a enviar" secundario alPresionar={() => intentar(() => enviarCodigo(correo))} />
          </>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
      <Tarjeta estilo={{ gap: 4 }}>
        <Text style={s.texto}>{yo.nombre || 'Sin nombre'} · {correo}</Text>
        <Text style={s.suave}>{yo.nombre ? 'Tu resumen diario se sube solo al abrir la app.' : 'Poné tu nombre en Más › Perfil para que tu pareja te reconozca.'}</Text>
      </Tarjeta>

      <TituloSeccion texto="Pareja" />
      {pareja ? (
        <Tarjeta estilo={{ gap: 10 }}>
          <Text style={s.texto}>Unido con {pareja.nombre || 'tu pareja'}</Text>
          <Boton texto="Ver comparación" alPresionar={() => router.push('/pareja')} />
          <Boton texto="Qué comparto" secundario alPresionar={() => router.push('/privacidad')} />
          <Boton
            texto="Separar las cuentas"
            secundario
            alPresionar={() =>
              Alert.alert('Separar', '¿Dejar de compartir el progreso?', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Separar', style: 'destructive', onPress: () => intentar(async () => { await separarPareja(); await cargar(); }) },
              ])
            }
          />
        </Tarjeta>
      ) : (
        <Tarjeta estilo={{ gap: 10 }}>
          <Text style={s.suave}>Tu código de pareja:</Text>
          <Text style={{ color: colores.texto, fontSize: 32, fontWeight: '800', letterSpacing: 6, textAlign: 'center' }}>{yo.codigo}</Text>
          <View style={[s.fila, { gap: 8 }]}>
            <View style={{ flex: 1 }}><Boton texto="Copiar" secundario alPresionar={() => Clipboard.setStringAsync(yo.codigo)} /></View>
            <View style={{ flex: 1 }}><Boton texto="Compartir" secundario alPresionar={() => Share.share({ message: `Mi código de NutriDúo: ${yo.codigo}` })} /></View>
          </View>
          <Text style={s.suave}>O escribí el código de tu pareja:</Text>
          <Campo etiqueta="Código de tu pareja" autoCapitalize="characters" autoCorrect={false} maxLength={6} value={codigoPareja} onChangeText={setCodigoPareja} />
          <Boton
            texto="Unir"
            deshabilitado={ocupado || codigoPareja.trim().length !== 6}
            alPresionar={() => intentar(async () => { const nombre = await unirPareja(codigoPareja); await cargar(); router.push('/privacidad'); Alert.alert('Listo', `Quedaste unido con ${nombre}. Ahora elegí qué querés compartir.`); })}
          />
        </Tarjeta>
      )}

      <Boton texto="Cerrar sesión" secundario alPresionar={() => intentar(async () => { await cerrarSesion(); setYo(null); setPareja(null); setEnviado(false); setCodigoCorreo(''); })} />
    </ScrollView>
  );
}

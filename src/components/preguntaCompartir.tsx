import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { siguientePregunta } from '../lib/privacidad';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { Boton, s, Tarjeta } from './ui';

/** Pregunta, de una en una, qué quiere compartir la persona con su pareja. Solo aparece con pareja unida. */
export function PreguntaCompartir() {
  const { datos, guardarAjustes } = useDatos();
  const a = datos.ajustes;
  if (!a.parejaUnida) return null;
  const p = siguientePregunta(a.compartir, datos.perfil.sexo === 'mujer' && a.ciclo.activo);
  if (!p) return null;
  const responder = (v: boolean) => guardarAjustes({ compartir: { ...a.compartir, [p.clave]: v } });
  return (
    <Tarjeta estilo={{ gap: 8, borderWidth: 1, borderColor: colores.acento }}>
      <Text style={[s.suave, { color: colores.acento, fontWeight: '600' }]}>PRIVACIDAD</Text>
      <Text style={[s.texto, { fontWeight: '600' }]}>{p.pregunta}</Text>
      <Text style={s.suave}>{p.detalle} Lo podés cambiar cuando quieras.</Text>
      <View style={[s.fila, { gap: 8 }]}>
        <View style={{ flex: 1 }}><Boton texto="No, es privado" secundario alPresionar={() => responder(false)} /></View>
        <View style={{ flex: 1 }}><Boton texto="Sí, compartir" alPresionar={() => responder(true)} /></View>
      </View>
      <Text style={[s.suave, { textAlign: 'center' }]} onPress={() => router.push('/privacidad')}>Ver todo lo que comparto</Text>
    </Tarjeta>
  );
}

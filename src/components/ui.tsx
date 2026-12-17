import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View, type SwitchProps, type TextInputProps, type ViewStyle } from 'react-native';

import { colores, espacio, radio } from '../lib/theme';

export function Tarjeta({ children, estilo }: { children: ReactNode; estilo?: ViewStyle }) {
  return <View style={[s.tarjeta, estilo]}>{children}</View>;
}

export function TituloSeccion({ texto, accion, alPresionar }: { texto: string; accion?: string; alPresionar?: () => void }) {
  return (
    <View style={s.filaTitulo}>
      <Text style={s.tituloSeccion}>{texto}</Text>
      {accion ? (
        <Pressable onPress={alPresionar} hitSlop={8}>
          <Text style={s.accion}>{accion}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Encabezado({ texto, derecha }: { texto: string; derecha?: ReactNode }) {
  return (
    <View style={s.encabezado}>
      <Text style={s.encabezadoTexto}>{texto.toUpperCase()}</Text>
      {derecha}
    </View>
  );
}

export function Boton({ texto, alPresionar, secundario, deshabilitado }: { texto: string; alPresionar: () => void; secundario?: boolean; deshabilitado?: boolean }) {
  return (
    <Pressable
      onPress={alPresionar}
      disabled={deshabilitado}
      style={({ pressed }) => [s.boton, secundario && s.botonSecundario, (pressed || deshabilitado) && { opacity: 0.6 }]}
    >
      <Text style={[s.botonTexto, secundario && { color: colores.texto }]}>{texto}</Text>
    </Pressable>
  );
}

export function Pastilla({ texto, activa, alPresionar }: { texto: string; activa: boolean; alPresionar: () => void }) {
  return (
    <Pressable onPress={alPresionar} style={[s.pastilla, activa && s.pastillaActiva]}>
      <Text style={[s.pastillaTexto, activa && { color: colores.principalTexto }]}>{texto}</Text>
    </Pressable>
  );
}

export function Campo({ etiqueta, unidad, ...props }: TextInputProps & { etiqueta: string; unidad?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.etiqueta}>{etiqueta}</Text>
      <View style={s.campo}>
        <TextInput placeholderTextColor={colores.textoSuave} style={s.campoTexto} {...props} />
        {unidad ? <Text style={s.unidad}>{unidad}</Text> : null}
      </View>
    </View>
  );
}

export function Opcion({ titulo, detalle, activa, alPresionar }: { titulo: string; detalle?: string; activa: boolean; alPresionar: () => void }) {
  return (
    <Pressable onPress={alPresionar} style={[s.opcion, activa && s.opcionActiva]}>
      <View style={{ flex: 1 }}>
        <Text style={s.opcionTitulo}>{titulo}</Text>
        {detalle ? <Text style={s.opcionDetalle}>{detalle}</Text> : null}
      </View>
      <View style={[s.radio, activa && s.radioActivo]} />
    </Pressable>
  );
}

/** Interruptor con colores claros: gris apagado, verde prendido. */
export function Interruptor(props: SwitchProps) {
  return <Switch trackColor={{ false: '#4A4A4A', true: colores.carbos }} ios_backgroundColor="#4A4A4A" thumbColor="#FFFFFF" {...props} />;
}

export const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  // En iPad y Mac el contenido no se estira más de 760 px y queda centrado.
  contenido: { padding: espacio.l, paddingBottom: 120, gap: espacio.m, width: '100%', maxWidth: 760, alignSelf: 'center' },
  tarjeta: { backgroundColor: colores.tarjeta, borderRadius: radio, padding: espacio.l },
  filaTitulo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: espacio.m },
  tituloSeccion: { color: colores.texto, fontSize: 18, fontWeight: '700' },
  accion: { color: colores.texto, textDecorationLine: 'underline', fontSize: 14 },
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: espacio.s },
  encabezadoTexto: { color: colores.texto, fontSize: 26, fontWeight: '900', letterSpacing: 1 },
  boton: { backgroundColor: colores.principal, borderRadius: radio, paddingVertical: 14, alignItems: 'center' },
  botonSecundario: { backgroundColor: colores.tarjetaAlta },
  botonTexto: { color: colores.principalTexto, fontSize: 16, fontWeight: '600' },
  pastilla: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: colores.tarjetaAlta },
  pastillaActiva: { backgroundColor: colores.principal },
  pastillaTexto: { color: colores.texto, fontSize: 13, fontWeight: '500' },
  etiqueta: { color: colores.texto, fontSize: 14, fontWeight: '600', marginBottom: 6 },
  campo: { flexDirection: 'row', alignItems: 'center', backgroundColor: colores.tarjetaAlta, borderRadius: 10, paddingHorizontal: 12 },
  campoTexto: { flex: 1, color: colores.texto, fontSize: 16, paddingVertical: 12 },
  unidad: { color: colores.textoSuave, fontSize: 14 },
  opcion: { flexDirection: 'row', alignItems: 'center', backgroundColor: colores.tarjeta, borderRadius: radio, padding: espacio.l, borderWidth: 1.5, borderColor: colores.borde },
  opcionActiva: { borderColor: colores.principal },
  opcionTitulo: { color: colores.texto, fontSize: 16, fontWeight: '600' },
  opcionDetalle: { color: colores.textoSuave, fontSize: 13, marginTop: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colores.textoSuave },
  radioActivo: { borderColor: colores.principal, backgroundColor: colores.principal },
  suave: { color: colores.textoSuave, fontSize: 13 },
  texto: { color: colores.texto, fontSize: 15 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
});

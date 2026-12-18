import { ScrollView, Text, View } from 'react-native';

import { Interruptor, s, Tarjeta, TituloSeccion } from '../components/ui';
import { CATEGORIAS } from '../lib/privacidad';
import { useDatos } from '../lib/store';

export default function Privacidad() {
  const { datos, guardarAjustes } = useDatos();
  const c = datos.ajustes.compartir;
  const esMujer = datos.perfil.sexo === 'mujer' && datos.ajustes.ciclo.activo;
  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40 }]}>
      <Text style={s.suave}>
        Todo empieza privado. Tu pareja solo ve lo que actives acá. Tus comidas, fotos, medidas, síntomas y notas nunca salen de tu teléfono.
      </Text>
      <TituloSeccion texto="Lo que ve tu pareja" />
      <Tarjeta estilo={{ gap: 14 }}>
        {CATEGORIAS.filter(x => !x.soloMujer || esMujer).map(x => (
          <View key={x.clave} style={[s.fila, { justifyContent: 'space-between', gap: 12 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.texto, { fontWeight: '600' }]}>{x.nombre}</Text>
              <Text style={s.suave}>{x.detalle}{c[x.clave] === undefined ? ' Todavía no elegiste.' : ''}</Text>
            </View>
            <Interruptor value={c[x.clave] === true} onValueChange={v => guardarAjustes({ compartir: { ...c, [x.clave]: v } })} />
          </View>
        ))}
      </Tarjeta>
      <Text style={s.suave}>
        Compartir una comida o un plan semanal se decide cada vez, con el botón “También para mi pareja”.
      </Text>
    </ScrollView>
  );
}

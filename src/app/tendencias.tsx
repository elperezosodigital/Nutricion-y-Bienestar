import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, Text, View } from 'react-native';

import { MiniLinea } from '../components/graficas';
import { s, Tarjeta } from '../components/ui';
import { hoy } from '../lib/fechas';
import { TENDENCIAS, tendencias } from '../lib/fitness';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

const fmt = (v: number | null, dec: number) => (v == null ? '—' : v.toLocaleString('es-CR', { maximumFractionDigits: dec, minimumFractionDigits: dec }));

export default function Tendencias() {
  const { datos } = useDatos();
  const lista = tendencias(datos, hoy());
  const conDatos = lista.filter(t => t.prom90 != null);

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Text style={s.suave}>Compara tu promedio de los últimos 90 días con el del último año. Hace falta al menos un mes de datos para marcar una tendencia.</Text>
      {!conDatos.length ? <Text style={s.texto}>Todavía no hay datos. Activá Apple Salud en Más › Apple Salud.</Text> : null}
      {conDatos.map(t => {
        const info = TENDENCIAS.find(x => x.clave === t.clave)!;
        const bueno = info.mejorArriba == null || t.direccion === 'igual' ? null : (t.direccion === 'sube') === info.mejorArriba;
        const color = bueno == null ? colores.textoSuave : bueno ? colores.carbos : colores.grasa;
        const icono = t.direccion === 'sube' ? 'arrow-up-circle' : t.direccion === 'baja' ? 'arrow-down-circle' : 'remove-circle';
        return (
          <Tarjeta key={t.clave} estilo={{ gap: 8 }}>
            <View style={[s.fila, { justifyContent: 'space-between' }]}>
              <Text style={[s.texto, { fontWeight: '700', flex: 1 }]}>{info.nombre}</Text>
              {t.direccion ? <Ionicons name={icono} size={22} color={color} /> : null}
            </View>
            <View style={[s.fila, { justifyContent: 'space-between', alignItems: 'flex-end' }]}>
              <View>
                <Text style={{ color: colores.texto, fontSize: 22, fontWeight: '700' }}>
                  {fmt(t.prom90, info.decimales)} <Text style={s.suave}>{info.unidad}</Text>
                </Text>
                <Text style={s.suave}>90 días · el año: {fmt(t.prom365, info.decimales)}</Text>
              </View>
              {t.porMes.length > 1 ? <MiniLinea valores={t.porMes} color={color === colores.textoSuave ? colores.calorias : color} alto={40} ancho={120} /> : null}
            </View>
            {t.direccion && t.direccion !== 'igual' && bueno != null ? (
              <Text style={{ color }}>{bueno ? 'Vas mejorando.' : 'Viene a la baja; ojo con esta.'}</Text>
            ) : null}
          </Tarjeta>
        );
      })}
    </ScrollView>
  );
}

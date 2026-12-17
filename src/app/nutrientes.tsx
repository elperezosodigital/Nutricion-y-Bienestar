import { useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { s, Tarjeta } from '../components/ui';
import { fechaLarga, hoy } from '../lib/fechas';
import { calcularResumen } from '../lib/resumen';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

/** Referencias diarias generales para adultos (OMS / FDA). */
const REFERENCIAS = { fibra: 28, azucar: 50, sodio: 2000 };

function Fila({ nombre, valor, meta, unidad, color, limite }: { nombre: string; valor: number; meta: number; unidad: string; color: string; limite?: boolean }) {
  const pct = Math.min(1, meta ? valor / meta : 0);
  return (
    <View style={{ gap: 4 }}>
      <View style={s.fila}>
        <Text style={[s.texto, { flex: 1 }]}>{nombre}</Text>
        <Text style={s.texto}>{Math.round(valor)} / {meta} {unidad}</Text>
      </View>
      <View style={{ height: 6, backgroundColor: colores.tarjetaAlta, borderRadius: 3 }}>
        <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: limite && valor > meta ? colores.peligro : color }} />
      </View>
    </View>
  );
}

export default function Nutrientes() {
  const { fecha = hoy() } = useLocalSearchParams<{ fecha?: string }>();
  const { datos } = useDatos();
  const { meta } = calcularResumen(datos);
  const delDia = datos.entradas.filter(e => e.fecha === fecha);
  const suma = (k: 'kcal' | 'proteina' | 'grasa' | 'carbos' | 'fibra' | 'azucar' | 'sodio') => delDia.reduce((x, e) => x + (e[k] ?? 0), 0);
  const conMicros = delDia.filter(e => e.fibra != null || e.azucar != null || e.sodio != null).length;

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Text style={s.suave}>{fechaLarga(fecha)} · {delDia.length} alimentos</Text>
      <Tarjeta estilo={{ gap: 14 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Macronutrientes</Text>
        <Fila nombre="Calorías" valor={suma('kcal')} meta={meta.kcal} unidad="kcal" color={colores.calorias} />
        <Fila nombre="Proteína" valor={suma('proteina')} meta={meta.proteina} unidad="g" color={colores.proteina} />
        <Fila nombre="Grasa" valor={suma('grasa')} meta={meta.grasa} unidad="g" color={colores.grasa} />
        <Fila nombre="Carbohidratos" valor={suma('carbos')} meta={meta.carbos} unidad="g" color={colores.carbos} />
      </Tarjeta>
      <Tarjeta estilo={{ gap: 14 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Otros nutrientes</Text>
        <Fila nombre="Fibra" valor={suma('fibra')} meta={REFERENCIAS.fibra} unidad="g" color={colores.carbos} />
        <Fila nombre="Azúcar" valor={suma('azucar')} meta={REFERENCIAS.azucar} unidad="g" color={colores.grasa} limite />
        <Fila nombre="Sodio" valor={suma('sodio')} meta={REFERENCIAS.sodio} unidad="mg" color={colores.calorias} limite />
        <Text style={s.suave}>
          {conMicros} de {delDia.length} alimentos traen estos datos (los escaneados con código de barras). Fibra: referencia mínima; azúcar y sodio: máximo recomendado.
        </Text>
      </Tarjeta>
    </ScrollView>
  );
}

import { useMemo, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { MiniLinea } from '../components/graficas';
import { Pastilla, s, Tarjeta } from '../components/ui';
import { fechaCorta, hoy, sumarDias } from '../lib/fechas';
import { gastoEn } from '../lib/resumen';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

const RANGOS = [
  ['1S', 7],
  ['1M', 30],
  ['3M', 90],
  ['6M', 182],
  ['1A', 365],
  ['Todo', 0],
] as const;

export default function Gasto() {
  const { datos } = useDatos();
  const ancho = useWindowDimensions().width - 64;
  const [rango, setRango] = useState<(typeof RANGOS)[number][0]>('1M');

  const serie = useMemo(() => {
    const primero = [...datos.entradas.map(e => e.fecha), ...datos.pesajes.map(p => p.fecha)].sort()[0] ?? hoy();
    // No mostrar días antes del primer dato.
    const conDatos = Math.max(7, Math.round((Date.parse(hoy()) - Date.parse(primero)) / 864e5) + 1);
    const dias = Math.min(RANGOS.find(r => r[0] === rango)![1] || conDatos, conDatos);
    // Como mucho ~60 puntos para que el cálculo sea rápido.
    const paso = Math.max(1, Math.ceil(dias / 60));
    const puntos: { fecha: string; gasto: number }[] = [];
    for (let i = dias - 1; i >= 0; i -= paso) {
      const f = sumarDias(hoy(), -i);
      puntos.push({ fecha: f, gasto: gastoEn(datos, f).gasto });
    }
    if (puntos[puntos.length - 1]?.fecha !== hoy()) puntos.push({ fecha: hoy(), gasto: gastoEn(datos, hoy()).gasto });
    return puntos;
  }, [datos, rango]);

  const valores = serie.map(p => p.gasto);
  const promedio = valores.length ? Math.round(valores.reduce((a, b) => a + b, 0) / valores.length) : 0;
  const cambio = valores.length > 1 ? valores[valores.length - 1] - valores[0] : 0;

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <View style={[s.fila, { backgroundColor: colores.tarjetaAlta, borderRadius: 999, padding: 3 }]}>
        {RANGOS.map(([r]) => (
          <Pastilla key={r} texto={r} activa={rango === r} alPresionar={() => setRango(r)} />
        ))}
      </View>
      <Tarjeta estilo={{ gap: 12 }}>
        <View style={s.fila}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colores.texto, fontSize: 24, fontWeight: '600' }}>{valores[valores.length - 1] ?? '—'} <Text style={s.suave}>kcal</Text></Text>
            <Text style={s.suave}>Gasto actual</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colores.texto, fontSize: 24, fontWeight: '600' }}>{promedio} <Text style={s.suave}>kcal</Text></Text>
            <Text style={s.suave}>Promedio</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colores.texto, fontSize: 24, fontWeight: '600' }}>{cambio > 0 ? '+' : ''}{cambio}</Text>
            <Text style={s.suave}>Cambio</Text>
          </View>
        </View>
        <MiniLinea valores={valores} color={colores.calorias} alto={180} ancho={ancho} puntos={valores.length <= 31} />
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          <Text style={s.suave}>{serie[0] ? fechaCorta(serie[0].fecha) : ''}</Text>
          <Text style={s.suave}>Hoy</Text>
        </View>
      </Tarjeta>
      <Text style={s.suave}>
        El gasto de cada día se calcula con lo que comiste y el cambio de tu peso tendencia en las 4 semanas anteriores. Los días marcados como incompletos no cuentan.
      </Text>
    </ScrollView>
  );
}

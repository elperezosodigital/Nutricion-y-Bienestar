import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Boton, Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { duracionAyuno } from '../lib/ayuno';
import { aFecha, desdeFecha, fechaLarga, hoy, sumarDias } from '../lib/fechas';
import { horasMin, miles } from '../lib/formato';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

const VASOS = [250, 350, 500];
const METAS_AYUNO = [12, 14, 16, 18];

export default function AguaAyuno() {
  const { datos, actualizar, guardarAjustes } = useDatos();
  const f = hoy();
  const ml = datos.agua[f] ?? 0;
  const meta = datos.ajustes.metaAguaMl;
  const ay = datos.ayuno;
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    if (!ay.inicio) return;
    const t = setInterval(() => setAhora(Date.now()), 30000);
    return () => clearInterval(t);
  }, [ay.inicio]);

  const sumarAgua = (n: number) => actualizar(d => ({ ...d, agua: { ...d.agua, [f]: Math.max(0, (d.agua[f] ?? 0) + n) } }));
  const empezar = () => actualizar(d => ({ ...d, ayuno: { ...d.ayuno, inicio: new Date().toISOString() } }));
  const terminar = () =>
    actualizar(d => ({
      ...d,
      ayuno: d.ayuno.inicio ? { ...d.ayuno, inicio: null, historial: [...d.ayuno.historial, { inicio: d.ayuno.inicio, fin: new Date().toISOString() }].slice(-60) } : d.ayuno,
    }));
  const dur = ay.inicio ? duracionAyuno(ay.inicio, ahora) : null;
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(f, i - 6));

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40, gap: 12 }]}>
      <TituloSeccion texto="Agua de hoy" />
      <Tarjeta estilo={{ gap: 10 }}>
        <Text style={[s.texto, { fontSize: 28, fontWeight: '700', color: colores.calorias }]}>
          {miles(ml)} <Text style={s.suave}>/ {miles(meta)} ml</Text>
        </Text>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: colores.tarjetaAlta }}>
          <View style={{ height: 10, borderRadius: 5, width: `${Math.min(100, (ml / meta) * 100)}%`, backgroundColor: colores.calorias }} />
        </View>
        <View style={[s.fila, { gap: 8 }]}>
          {VASOS.map(v => (
            <View key={v} style={{ flex: 1 }}><Boton texto={`+${v} ml`} alPresionar={() => sumarAgua(v)} /></View>
          ))}
        </View>
        <Text style={[s.suave, { textAlign: 'center' }]} onPress={() => sumarAgua(-250)}>Quitar 250 ml</Text>
        <Text style={s.suave}>Meta por día:</Text>
        <View style={[s.fila, { flexWrap: 'wrap' }]}>
          {[2000, 2500, 3000, 3500].map(m => <Pastilla key={m} texto={`${m / 1000} L`.replace('.', ',')} activa={meta === m} alPresionar={() => guardarAjustes({ metaAguaMl: m })} />)}
        </View>
        <View style={[s.fila, { justifyContent: 'space-between', marginTop: 4 }]}>
          {semana.map(d => (
            <View key={d} style={{ alignItems: 'center', gap: 4 }}>
              <View style={{ width: 14, height: 50, borderRadius: 4, backgroundColor: colores.tarjetaAlta, justifyContent: 'flex-end' }}>
                <View style={{ height: `${Math.min(100, ((datos.agua[d] ?? 0) / meta) * 100)}%`, borderRadius: 4, backgroundColor: colores.calorias }} />
              </View>
              <Text style={[s.suave, { fontSize: 11 }]}>{['D', 'L', 'K', 'M', 'J', 'V', 'S'][desdeFecha(d).getDay()]}</Text>
            </View>
          ))}
        </View>
      </Tarjeta>

      <TituloSeccion texto="Ayuno" />
      <Tarjeta estilo={{ gap: 10 }}>
        {dur ? (
          <>
            <Text style={[s.texto, { fontSize: 28, fontWeight: '700', color: dur.horas >= ay.metaHoras ? colores.carbos : colores.texto }]}>
              {dur.horas} h {String(dur.minutos).padStart(2, '0')} min
            </Text>
            <Text style={s.suave}>
              {dur.horas >= ay.metaHoras ? `¡Llegaste a tu meta de ${ay.metaHoras} horas!` : `Faltan ${horasMin(ay.metaHoras * 60 - dur.total)} para tu meta de ${ay.metaHoras} h.`}
            </Text>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: colores.tarjetaAlta }}>
              <View style={{ height: 10, borderRadius: 5, width: `${Math.min(100, (dur.total / (ay.metaHoras * 60)) * 100)}%`, backgroundColor: colores.carbos }} />
            </View>
            <Boton texto="Terminar ayuno" alPresionar={terminar} />
          </>
        ) : (
          <>
            <Text style={s.texto}>Empezá el reloj cuando termines de comer.</Text>
            <Boton texto="Empezar ayuno" alPresionar={empezar} />
          </>
        )}
        <Text style={s.suave}>Meta de horas:</Text>
        <View style={[s.fila, { flexWrap: 'wrap' }]}>
          {METAS_AYUNO.map(h => <Pastilla key={h} texto={`${h}:${24 - h}`} activa={ay.metaHoras === h} alPresionar={() => actualizar(d => ({ ...d, ayuno: { ...d.ayuno, metaHoras: h } }))} />)}
        </View>
        {ay.historial.slice(-5).reverse().map(x => {
          const d = duracionAyuno(x.inicio, new Date(x.fin).getTime());
          return (
            <View key={x.inicio} style={[s.fila, { justifyContent: 'space-between' }]}>
              <Text style={s.suave}>{fechaLarga(aFecha(new Date(x.fin)))}</Text>
              <Text style={[s.texto, { color: d.horas >= ay.metaHoras ? colores.carbos : colores.texto }]}>{horasMin(d.total)}</Text>
            </View>
          );
        })}
        <Text style={s.suave}>El ayuno es opcional; lo que cuenta para tu peso son las calorías de la semana.</Text>
      </Tarjeta>
    </ScrollView>
  );
}

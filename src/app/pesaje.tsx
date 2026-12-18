import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { MiniLinea } from '../components/graficas';
import { Boton, Campo, Pastilla, s, Tarjeta } from '../components/ui';
import { estadoCiclo } from '../lib/ciclo';
import { desdeUnidad, enUnidad, peso, peso1 } from '../lib/unidades';
import { pesoTendencia } from '../lib/calculos';
import { fechaLarga, hoy } from '../lib/fechas';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

export default function Pesaje() {
  const { datos, guardarPesaje, borrarPesaje, guardarAjustes } = useDatos();
  const hoyFecha = hoy();
  const deHoy = datos.pesajes.find(p => p.fecha === hoyFecha);
  const u = datos.ajustes.unidadPeso;
  const ciclo = datos.perfil.sexo === 'mujer' && datos.ajustes.ciclo.activo ? estadoCiclo(datos.ciclo, datos.ajustes.ciclo, hoyFecha) : null;
  const [kg, setKg] = useState(deHoy ? String(Math.round(enUnidad(deHoy.kg, u) * 10) / 10).replace('.', ',') : '');
  const tendencia = pesoTendencia(datos.pesajes);
  const lista = [...datos.pesajes].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const tendenciaDe = (fecha: string) => tendencia.find(t => t.fecha === fecha)?.kg;

  const guardar = () => {
    const n = desdeUnidad(Number(kg.replace(',', '.')), u);
    if (!Number.isFinite(n) || n < 25 || n > 350) {
      Alert.alert('Peso no válido', u === 'kg' ? 'Escribí el peso en kilos, por ejemplo 84,5.' : 'Escribí el peso en libras, por ejemplo 186,2.');
      return;
    }
    guardarPesaje({ fecha: hoyFecha, kg: Math.round(n * 100) / 100 });
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
      <Tarjeta estilo={{ gap: 12 }}>
        <Campo etiqueta="Peso de hoy" unidad={u} keyboardType="decimal-pad" value={kg} onChangeText={setKg} />
        <View style={[s.fila, { gap: 8 }]}>
          <Pastilla texto="Kilos" activa={u === 'kg'} alPresionar={() => { guardarAjustes({ unidadPeso: 'kg' }); setKg(''); }} />
          <Pastilla texto="Libras" activa={u === 'lb'} alPresionar={() => { guardarAjustes({ unidadPeso: 'lb' }); setKg(''); }} />
        </View>
        {kg && Number(kg.replace(',', '.')) > 0 ? <Text style={s.suave}>= {peso1(desdeUnidad(Number(kg.replace(',', '.')), u), u === 'kg' ? 'lb' : 'kg')}</Text> : null}
        <Boton texto="Guardar" alPresionar={guardar} />
      </Tarjeta>

      <Tarjeta estilo={{ gap: 8 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Tendencia</Text>
        <MiniLinea valores={tendencia.slice(-30).map(t => t.kg)} color={colores.proteina} ancho={300} alto={90} />
        <Text style={s.suave}>La tendencia suaviza los cambios de agua de un día para otro.</Text>
        {ciclo && (ciclo.fase === 'lutea' && (ciclo.diasParaRegla ?? 99) <= 7 || ciclo.fase === 'menstrual') ? (
          <Text style={[s.suave, { color: colores.regla }]}>Estás cerca de la regla o en ella: es normal que el peso suba 1 o 2 kg (2 a 4 lb) por agua. Baja solo en pocos días.</Text>
        ) : null}
      </Tarjeta>

      {lista.map(p => (
        <Pressable
          key={p.fecha}
          onLongPress={() =>
            Alert.alert('Borrar pesaje', `¿Borrar el pesaje de ${fechaLarga(p.fecha)}?`, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Borrar', style: 'destructive', onPress: () => borrarPesaje(p.fecha) },
            ])
          }
        >
          <View style={[s.fila, { backgroundColor: colores.tarjeta, borderRadius: 10, padding: 12 }]}>
            <Text style={[s.texto, { flex: 1 }]}>{peso(p.kg)}</Text>
            <Text style={s.suave}>tend. {tendenciaDe(p.fecha) != null ? peso1(tendenciaDe(p.fecha)!) : '—'} · {fechaLarga(p.fecha)}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Campo, Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { DISCOS_KG, DISCOS_LB, discosPorLado } from '../lib/discos';
import { EQUIPOS } from '../lib/ejercicios';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { Equipo, PerfilGym } from '../lib/types';
import { aKg, aLb, peso1 } from '../lib/unidades';

const COLOR_DISCO: Record<string, string> = {
  '25': '#E5533D', '20': '#4D8DF7', '15': '#F2C94C', '10': '#5DBB7A', '5': '#F2F2F2', '2.5': '#9A9A9A', '1.25': '#9A9A9A',
  '45': '#4D8DF7', '35': '#F2C94C',
};
const SALTOS: Equipo[] = ['barra', 'mancuernas', 'maquina', 'polea'];

export default function Discos() {
  const params = useLocalSearchParams<{ kg?: string }>();
  const { datos, guardarAjustes } = useDatos();
  const gym = datos.ajustes.gyms.find(g => g.id === datos.ajustes.gymActual) ?? datos.ajustes.gyms[0];
  const u = gym.unidad ?? datos.ajustes.unidadPeso;
  const lista = u === 'kg' ? DISCOS_KG : DISCOS_LB;
  const barra = gym.barra ?? (u === 'kg' ? 20 : 45);
  const disponibles = gym.discos ?? lista;
  const inicialKg = Number(params.kg ?? 0);
  const [objetivo, setObjetivo] = useState(inicialKg ? String(Math.round((u === 'kg' ? inicialKg : aLb(inicialKg)) * 10) / 10).replace('.', ',') : '');
  const total = Number(objetivo.replace(',', '.')) || 0;
  const r = discosPorLado(total, barra, disponibles);

  const cambiarGym = (c: Partial<PerfilGym>) => guardarAjustes({ gyms: datos.ajustes.gyms.map(g => (g.id === gym.id ? { ...g, ...c } : g)) });

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40, gap: 12 }]} keyboardShouldPersistTaps="handled">
      <Text style={s.suave}>Lugar: {gym.nombre}</Text>
      <Campo etiqueta="Peso total con barra" unidad={u} keyboardType="decimal-pad" value={objetivo} onChangeText={setObjetivo} autoFocus={!objetivo} />
      {total ? (
        <Tarjeta estilo={{ gap: 10, alignItems: 'center' }}>
          <Text style={s.suave}>Por lado:</Text>
          <View style={[s.fila, { gap: 4, alignItems: 'center' }]}>
            <View style={{ width: 40, height: 8, backgroundColor: colores.textoSuave, borderRadius: 2 }} />
            {r.usados.map((d, i) => (
              <View key={i} style={{ width: 22, height: 40 + Math.min(80, d * (u === 'kg' ? 3.2 : 1.5)), borderRadius: 4, backgroundColor: COLOR_DISCO[String(d)] ?? colores.tarjetaAlta, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 9, fontWeight: '700', color: '#121212', transform: [{ rotate: '-90deg' }] }}>{String(d).replace('.', ',')}</Text>
              </View>
            ))}
          </View>
          <Text style={[s.texto, { fontSize: 16, fontWeight: '600' }]}>{r.usados.length ? r.usados.map(d => String(d).replace('.', ',')).join(' + ') : 'Solo la barra'}</Text>
          <Text style={s.suave}>
            Total {peso1(u === 'kg' ? r.real : aKg(r.real), u)} ({peso1(u === 'kg' ? r.real : aKg(r.real), u === 'kg' ? 'lb' : 'kg')})
            {r.falta > 0 ? ` · faltan ${String(r.falta).replace('.', ',')} ${u} que no se pueden armar con tus discos` : ''}
          </Text>
        </Tarjeta>
      ) : null}

      <TituloSeccion texto={`Equipo de ${gym.nombre}`} />
      <Tarjeta estilo={{ gap: 10 }}>
        <Text style={s.suave}>Los discos de este lugar están en:</Text>
        <View style={s.fila}>
          <Pastilla texto="Kilos" activa={u === 'kg'} alPresionar={() => cambiarGym({ unidad: 'kg', barra: 20, discos: DISCOS_KG, saltos: undefined })} />
          <Pastilla texto="Libras" activa={u === 'lb'} alPresionar={() => cambiarGym({ unidad: 'lb', barra: 45, discos: DISCOS_LB, saltos: undefined })} />
        </View>
        <Text style={s.suave}>Barra:</Text>
        <View style={[s.fila, { flexWrap: 'wrap' }]}>
          {(u === 'kg' ? [10, 15, 20] : [15, 25, 35, 45]).map(b => <Pastilla key={b} texto={`${b} ${u}`} activa={barra === b} alPresionar={() => cambiarGym({ unidad: u, barra: b })} />)}
        </View>
        <Text style={s.suave}>Discos que hay (tocá para quitar o poner):</Text>
        <View style={[s.fila, { flexWrap: 'wrap' }]}>
          {lista.map(d => (
            <Pastilla
              key={d}
              texto={`${String(d).replace('.', ',')} ${u}`}
              activa={disponibles.includes(d)}
              alPresionar={() => cambiarGym({ unidad: u, discos: disponibles.includes(d) ? disponibles.filter(x => x !== d) : [...disponibles, d] })}
            />
          ))}
        </View>
        <Text style={s.suave}>Salto más chico que se puede subir:</Text>
        {SALTOS.map(e => {
          const actual = gym.saltos?.[e];
          const opciones = u === 'kg' ? [1, 2, 2.5, 5] : [2.5, 5, 10];
          return (
            <View key={e} style={[s.fila, { flexWrap: 'wrap' }]}>
              <Text style={[s.texto, { width: 96 }]}>{EQUIPOS[e]}</Text>
              {opciones.map(o => (
                <Pastilla key={o} texto={`${String(o).replace('.', ',')} ${u}`} activa={actual === o} alPresionar={() => cambiarGym({ unidad: u, saltos: { ...gym.saltos, [e]: o } })} />
              ))}
            </View>
          );
        })}
        <Text style={s.suave}>Las rutinas sugieren pesos con estos saltos. Si el salto es grande para el peso, primero te pide más repeticiones.</Text>
      </Tarjeta>
    </ScrollView>
  );
}

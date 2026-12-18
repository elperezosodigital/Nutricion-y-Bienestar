import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { MiniLinea } from '../components/graficas';
import { s, Tarjeta } from '../components/ui';
import { buscarEjercicio, EQUIPOS, fmtKg, GRUPOS, historialEjercicio, seriesHechas, textoSerie } from '../lib/ejercicios';
import { fechaCorta, fechaLarga } from '../lib/fechas';
import { miles } from '../lib/formato';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { peso, pesoEntero } from '../lib/unidades';
import { puntajeFuerza, recordAnio } from '../lib/fuerza';
import { hoy } from '../lib/fechas';

export default function EjercicioDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { datos } = useDatos();
  const ancho = Math.min(useWindowDimensions().width, 760) - 64;
  const info = buscarEjercicio(id, datos.misEjercicios);
  const hist = historialEjercicio(id, datos.sesiones);
  const mejor1RM = hist.length ? hist.reduce((a, b) => (b.unoRM > a.unoRM ? b : a)) : null;
  const mejorKg = hist.length ? hist.reduce((a, b) => (b.mejorKg > a.mejorKg ? b : a)) : null;
  const mejorVol = hist.length ? hist.reduce((a, b) => (b.volumen > a.volumen ? b : a)) : null;
  const sesiones = datos.sesiones.filter(x => x.ejercicios.some(e => e.ejercicioId === id)).sort((a, b) => b.inicio.localeCompare(a.inicio));

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Stack.Screen options={{ title: info.nombre }} />
      <Text style={s.suave}>{GRUPOS[info.grupo]} · {EQUIPOS[info.equipo]}</Text>

      {!hist.length ? <Text style={s.texto}>Todavía no hay series de este ejercicio. Aparecen aquí al terminar un entrenamiento.</Text> : null}

      {hist.length ? (
        <>
          <View style={[s.fila, { gap: 10 }]}>
            {[
              ['1RM estimado', mejor1RM ? peso(mejor1RM.unoRM) : '—', mejor1RM?.fecha],
              ['Más peso', mejorKg ? peso(mejorKg.mejorKg) : '—', mejorKg?.fecha],
              ['Mejor volumen', mejorVol ? pesoEntero(mejorVol.volumen) : '—', mejorVol?.fecha],
            ].map(([n, v, f]) => (
              <Tarjeta key={n} estilo={{ flex: 1, padding: 12, gap: 2 }}>
                <Text style={s.suave}>{n}</Text>
                <Text style={{ color: colores.texto, fontSize: 18, fontWeight: '700' }}>{v}</Text>
                {f ? <Text style={s.suave}>{fechaCorta(f)}</Text> : null}
              </Tarjeta>
            ))}
          </View>

          {(() => {
            const pf = puntajeFuerza(datos, id);
            const ra = recordAnio(datos, id, hoy().slice(0, 4));
            return pf || ra ? (
              <Tarjeta estilo={{ gap: 4 }}>
                {pf ? (
                  <>
                    <Text style={s.suave}>Puntaje de fuerza</Text>
                    <Text style={[s.texto, { fontSize: 24, fontWeight: '700', color: colores.carbos }]}>{pf.puntaje} <Text style={s.suave}>/ 100 · {pf.nivel}</Text></Text>
                    <Text style={s.suave}>Levantás {String(pf.ratio).replace('.', ',')} veces tu peso (1RM estimado), ajustado por tu sexo y edad. Es una guía aproximada.</Text>
                  </>
                ) : null}
                {ra ? (
                  <Text style={[s.texto, { marginTop: 6 }]}>
                    Récord del {hoy().slice(0, 4)}: {peso(ra.unoRM)} el {fechaCorta(ra.fecha)}{ra.superaHistorico ? ' · ¡tu mejor marca de siempre!' : ''}
                  </Text>
                ) : null}
              </Tarjeta>
            ) : null;
          })()}

          <Text style={s.tituloSeccion}>1RM estimado por sesión</Text>
          <Tarjeta estilo={{ gap: 6 }}>
            <MiniLinea valores={hist.map(h => h.unoRM)} color={colores.proteina} alto={110} ancho={ancho} puntos />
            <Text style={s.suave}>
              {hist.length > 1
                ? `${fechaCorta(hist[0].fecha)}: ${peso(hist[0].unoRM)} → ${fechaCorta(hist[hist.length - 1].fecha)}: ${peso(hist[hist.length - 1].unoRM)}`
                : 'Con dos sesiones o más se ve cómo vas subiendo.'}
            </Text>
          </Tarjeta>

          <Text style={s.tituloSeccion}>Volumen por sesión</Text>
          <Tarjeta>
            <MiniLinea valores={hist.map(h => h.volumen)} color={colores.carbos} alto={80} ancho={ancho} puntos />
          </Tarjeta>
        </>
      ) : null}

      {sesiones.length ? <Text style={s.tituloSeccion}>Historial</Text> : null}
      {sesiones.map(ses => (
        <Pressable key={ses.id} onPress={() => router.push({ pathname: '/sesion', params: { id: ses.id } })}>
          <Tarjeta estilo={{ gap: 4, padding: 12 }}>
            <View style={[s.fila, { justifyContent: 'space-between' }]}>
              <Text style={[s.texto, { fontWeight: '600' }]}>{fechaLarga(ses.fecha)}</Text>
              <Text style={s.suave}>{ses.nombre}</Text>
            </View>
            {ses.ejercicios
              .filter(e => e.ejercicioId === id)
              .flatMap(seriesHechas)
              .map((x, i) => (
                <Text key={i} style={s.suave}>
                  Serie {i + 1}: {textoSerie(x)}
                </Text>
              ))}
          </Tarjeta>
        </Pressable>
      ))}
    </ScrollView>
  );
}

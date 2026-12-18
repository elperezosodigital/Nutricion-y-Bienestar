import { ScrollView, Text, View } from 'react-native';

import { BarrasApiladas } from '../components/graficas';
import { s, Tarjeta } from '../components/ui';
import { desdeFecha, fechaLarga, hoy, sumarDias } from '../lib/fechas';
import { horasMin } from '../lib/formato';
import { useDatos } from '../lib/store';
import { deudaSueno, horaParaAcostarse, NECESIDAD_SUENO, puntajeSueno } from '../lib/bienestar';
import { colores } from '../lib/theme';

const INICIAL = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const FASES = [
  { clave: 'profundo', nombre: 'Profundo', color: colores.profundo },
  { clave: 'ligero', nombre: 'Ligero', color: colores.ligero },
  { clave: 'rem', nombre: 'REM', color: colores.rem },
  { clave: 'despierto', nombre: 'Despierto', color: colores.despierto },
] as const;

export default function Sueno() {
  const { datos } = useDatos();
  const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(hoy(), i - 6));
  const noches = fechas.map(f => datos.salud[f]?.sueno ?? null);
  const conDatos = noches.filter((n): n is NonNullable<typeof n> => !!n && n.total > 0);
  const promedio = conDatos.length ? conDatos.reduce((a, n) => a + n.total, 0) / conDatos.length : 0;

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      {(() => {
        const p = puntajeSueno(datos, hoy());
        const deuda = deudaSueno(datos, hoy());
        const acostarse = horaParaAcostarse(datos, hoy());
        if (!p && deuda == null) return null;
        return (
          <Tarjeta estilo={{ gap: 8 }}>
            {p ? (
              <>
                <Text style={s.suave}>Puntaje de sueño de anoche</Text>
                <Text style={{ color: p.puntaje >= 75 ? colores.carbos : p.puntaje >= 50 ? colores.grasa : colores.mover, fontSize: 32, fontWeight: '800' }}>{p.puntaje}</Text>
                <Text style={s.suave}>
                  Duración {p.duracion}/50 · constancia {p.constancia}/30{p.desvioMin != null ? ` (tu hora de dormir varía ±${p.desvioMin} min)` : ''} · interrupciones {p.interrupciones}/20
                </Text>
              </>
            ) : null}
            {deuda != null ? (
              <Text style={s.texto}>
                Deuda de sueño de la semana: <Text style={{ fontWeight: '700', color: deuda > 300 ? colores.mover : colores.texto }}>{horasMin(deuda)}</Text>
                <Text style={s.suave}> (contra {NECESIDAD_SUENO / 60} h por noche)</Text>
              </Text>
            ) : null}
            {acostarse ? <Text style={s.texto}>Para dormir lo que necesitás, acostate hoy a las <Text style={{ fontWeight: '700' }}>{acostarse}</Text>.</Text> : null}
          </Tarjeta>
        );
      })()}
      <Tarjeta estilo={{ gap: 6 }}>
        <Text style={s.suave}>Promedio últimos 7 días</Text>
        <Text style={{ color: colores.texto, fontSize: 28, fontWeight: '600' }}>{conDatos.length ? horasMin(promedio) : '—'}</Text>
        <BarrasApiladas
          partes={noches.map(n => (n ? FASES.map(f => n[f.clave]) : [0, 0, 0, 0]))}
          etiquetas={fechas.map(f => INICIAL[desdeFecha(f).getDay()])}
          colores={FASES.map(f => f.color)}
          alto={150}
          ancho={300}
        />
        <View style={[s.fila, { flexWrap: 'wrap', gap: 12 }]}>
          {FASES.map(f => (
            <View key={f.clave} style={[s.fila, { gap: 4 }]}>
              <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: f.color }} />
              <Text style={s.suave}>{f.nombre}</Text>
            </View>
          ))}
        </View>
      </Tarjeta>

      {fechas
        .slice()
        .reverse()
        .map(f => {
          const n = datos.salud[f]?.sueno;
          return (
            <View key={f} style={[s.fila, { backgroundColor: colores.tarjeta, borderRadius: 10, padding: 12 }]}>
              <Text style={[s.texto, { flex: 1 }]}>{fechaLarga(f)}</Text>
              <Text style={s.suave}>
                {n && n.total ? `${horasMin(n.total)} · profundo ${horasMin(n.profundo)} · REM ${horasMin(n.rem)}` : 'Sin datos'}
              </Text>
            </View>
          );
        })}
      <Text style={s.suave}>Los datos vienen de la app Sueño del Apple Watch a través de Apple Salud.</Text>
    </ScrollView>
  );
}

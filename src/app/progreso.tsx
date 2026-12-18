import { useMemo, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { MiniLinea } from '../components/graficas';
import { Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { fechaCorta, hoy, sumarDias } from '../lib/fechas';
import { horasMin, miles } from '../lib/formato';
import { estadisticas, gastoAl, resumenesDiarios, type EstadisticasPeriodo } from '../lib/estadisticas';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { peso, pesoEntero } from '../lib/unidades';

const RANGOS = [
  ['1S', 7],
  ['1M', 30],
  ['3M', 90],
  ['6M', 182],
  ['1A', 365],
] as const;

type Fila = { nombre: string; actual: number | null; antes: number | null; formato: (n: number) => string; mejorSiBaja?: boolean; neutral?: boolean };

function Comparacion({ filas }: { filas: Fila[] }) {
  return (
    <Tarjeta estilo={{ paddingVertical: 4 }}>
      <View style={[s.fila, { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colores.borde }]}>
        <Text style={[s.suave, { flex: 1.4 }]} />
        <Text style={[s.suave, { flex: 1, textAlign: 'right' }]}>Este periodo</Text>
        <Text style={[s.suave, { flex: 1, textAlign: 'right' }]}>Anterior</Text>
      </View>
      {filas.map((f, i) => {
        const dif = f.actual != null && f.antes != null ? f.actual - f.antes : null;
        const color = dif == null || dif === 0 || f.neutral ? colores.textoSuave : (dif < 0) === !!f.mejorSiBaja ? colores.carbos : colores.proteina;
        return (
          <View key={f.nombre} style={[s.fila, { paddingVertical: 10, borderBottomWidth: i < filas.length - 1 ? 1 : 0, borderBottomColor: colores.borde }]}>
            <Text style={[s.texto, { flex: 1.4 }]}>{f.nombre}</Text>
            <Text style={[s.texto, { flex: 1, textAlign: 'right', fontWeight: '600' }]}>
              {f.actual != null ? f.formato(f.actual) : '—'}
              {dif != null && dif !== 0 ? <Text style={{ color, fontSize: 12 }}> {dif > 0 ? '▲' : '▼'}</Text> : null}
            </Text>
            <Text style={[s.suave, { flex: 1, textAlign: 'right' }]}>{f.antes != null ? f.formato(f.antes) : '—'}</Text>
          </View>
        );
      })}
    </Tarjeta>
  );
}

export function filasComparacion(a: EstadisticasPeriodo, b: EstadisticasPeriodo, bajar: boolean): Fila[] {
  const kg = (n: number) => peso(n, { signo: true });
  return [
    { nombre: 'Días registrados', actual: a.diasRegistrados, antes: b.diasRegistrados, formato: n => `${n}/${a.dias}` },
    { nombre: 'Calorías promedio', actual: a.kcal, antes: b.kcal, formato: n => `${miles(n)} kcal`, neutral: true },
    { nombre: 'Proteína promedio', actual: a.proteina, antes: b.proteina, formato: n => `${n} g` },
    { nombre: 'Cambio de peso', actual: a.cambioPeso, antes: b.cambioPeso, formato: kg, mejorSiBaja: bajar },
    { nombre: 'Pasos al día', actual: a.pasos, antes: b.pasos, formato: miles },
    { nombre: 'Calorías activas', actual: a.kcalActivas, antes: b.kcalActivas, formato: n => `${miles(n)} kcal` },
    { nombre: 'Sueño', actual: a.suenoMin, antes: b.suenoMin, formato: horasMin },
  ];
}

export default function Progreso() {
  const { datos } = useDatos();
  const ancho = useWindowDimensions().width - 64;
  const [rango, setRango] = useState<(typeof RANGOS)[number][0]>('1M');
  const dias = RANGOS.find(r => r[0] === rango)![1];

  const { actual, anterior, serie } = useMemo(() => {
    const fin = hoy();
    const inicio = sumarDias(fin, -(dias - 1));
    const actualDias = resumenesDiarios(datos, inicio, fin);
    const anteriorDias = resumenesDiarios(datos, sumarDias(inicio, -dias), sumarDias(inicio, -1));
    return { actual: estadisticas(actualDias), anterior: estadisticas(anteriorDias), serie: actualDias };
  }, [datos, dias]);

  const pesos = serie.filter(x => x.pesoTendencia != null).map(x => x.pesoTendencia as number);
  const kcal = serie.filter(x => (x.kcal ?? 0) > 0).map(x => x.kcal as number);
  const cintura = datos.medidas.filter(m => m.cintura != null && m.fecha >= sumarDias(hoy(), -(dias - 1)));
  const gastoHoy = gastoAl(datos, hoy());
  const gastoAntes = gastoAl(datos, sumarDias(hoy(), -dias));

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <View style={[s.fila, { backgroundColor: colores.tarjetaAlta, borderRadius: 999, padding: 3 }]}>
        {RANGOS.map(([r]) => (
          <Pastilla key={r} texto={r} activa={rango === r} alPresionar={() => setRango(r)} />
        ))}
      </View>
      <Text style={s.suave}>
        {fechaCorta(serie[0].fecha)} a hoy, comparado con los {dias} días anteriores.
      </Text>

      <Comparacion filas={filasComparacion(actual, anterior, datos.perfil.objetivo !== 'subir')} />

      <TituloSeccion texto="Peso tendencia" />
      <Tarjeta estilo={{ gap: 8 }}>
        <MiniLinea valores={pesos} color={colores.proteina} alto={120} ancho={ancho} />
        <Text style={s.suave}>
          {actual.pesoInicio != null && actual.pesoFin != null ? `${peso(actual.pesoInicio)} → ${peso(actual.pesoFin)}` : 'Registrá tu peso para ver la tendencia.'}
        </Text>
      </Tarjeta>

      <TituloSeccion texto="Calorías por día" />
      <Tarjeta>
        <MiniLinea valores={kcal} color={colores.calorias} alto={100} ancho={ancho} />
      </Tarjeta>

      <TituloSeccion texto="Gasto y cintura" />
      <View style={[s.fila, { gap: 12 }]}>
        <Tarjeta estilo={{ flex: 1, gap: 4 }}>
          <Text style={s.texto}>Gasto</Text>
          <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>{miles(gastoHoy)} <Text style={s.suave}>kcal</Text></Text>
          <Text style={s.suave}>
            {gastoHoy - gastoAntes >= 0 ? '+' : ''}
            {gastoHoy - gastoAntes} desde hace {dias} días
          </Text>
        </Tarjeta>
        <Tarjeta estilo={{ flex: 1, gap: 4 }}>
          <Text style={s.texto}>Cintura</Text>
          <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>{cintura.length ? `${cintura[cintura.length - 1].cintura}` : '—'} <Text style={s.suave}>cm</Text></Text>
          <Text style={s.suave}>
            {cintura.length > 1 ? `${((cintura[cintura.length - 1].cintura as number) - (cintura[0].cintura as number)).toFixed(1)} cm en el periodo` : 'Sin medidas en el periodo'}
          </Text>
        </Tarjeta>
      </View>
    </ScrollView>
  );
}

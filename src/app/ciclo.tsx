import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Boton, Interruptor, Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { CONSEJO_FASE, estadoCiclo, NOMBRE_FASE, SINTOMAS, tipoDia } from '../lib/ciclo';
import { desdeFecha, fechaCorta, fechaLarga, hoy as hoyFn } from '../lib/fechas';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { DiaCiclo, Flujo } from '../lib/types';

const FLUJOS: { v: Flujo | null; t: string }[] = [
  { v: null, t: 'Nada' },
  { v: 'manchado', t: 'Manchado' },
  { v: 'ligero', t: 'Ligero' },
  { v: 'medio', t: 'Medio' },
  { v: 'abundante', t: 'Abundante' },
];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];

const COLOR_TIPO = {
  regla: colores.regla,
  manchado: 'rgba(224,86,122,0.4)',
  prevista: 'rgba(224,86,122,0.25)',
  fertil: 'rgba(127,200,169,0.3)',
  ovulacion: colores.fertil,
} as const;

export default function Ciclo() {
  const { datos, actualizar, guardarAjustes } = useDatos();
  const hoy = hoyFn();
  const [fecha, setFecha] = useState(hoy);
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const a = datos.ajustes.ciclo;
  const e = useMemo(() => estadoCiclo(datos.ciclo, a, hoy), [datos.ciclo, a, hoy]);
  const dia: DiaCiclo = datos.ciclo[fecha] ?? { flujo: null, sintomas: [] };

  const guardarDia = (cambio: Partial<DiaCiclo>) =>
    actualizar(d => {
      const nuevo = { ...dia, ...cambio, deSalud: false };
      const ciclo = { ...d.ciclo };
      if (!nuevo.flujo && !nuevo.sintomas.length && !nuevo.nota) delete ciclo[fecha];
      else ciclo[fecha] = nuevo;
      return { ...d, ciclo };
    });

  if (!a.activo) {
    return (
      <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { gap: 12 }]}>
        <Tarjeta estilo={{ gap: 10 }}>
          <Text style={[s.texto, { fontWeight: '600', fontSize: 18 }]}>Seguimiento del ciclo</Text>
          <Text style={s.suave}>
            Registrá tu regla y tus síntomas para ver en qué fase estás, cuándo viene la próxima y cómo afecta tu peso, hambre, sueño y entrenos.
            Es privado: tu pareja no ve nada salvo que vos lo elijas.
          </Text>
          <Boton texto="Activar" alPresionar={() => guardarAjustes({ ciclo: { ...a, activo: true } })} />
        </Tarjeta>
      </ScrollView>
    );
  }

  // Calendario del mes
  const [anio, m] = mes.split('-').map(Number);
  const primero = `${mes}-01`;
  const offset = desdeFecha(primero).getDay();
  const diasMes = new Date(anio, m, 0).getDate();
  const celdas: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: diasMes }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`)];
  const moverMes = (n: number) => {
    const d = new Date(anio, m - 1 + n, 1);
    setMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40, gap: 12 }]}>
      <Tarjeta estilo={{ gap: 6 }}>
        {e.fase ? (
          <>
            <Text style={s.suave}>Día {e.dia} del ciclo</Text>
            <Text style={[s.texto, { fontSize: 24, fontWeight: '700', color: e.fase === 'menstrual' ? colores.regla : colores.texto }]}>Fase {NOMBRE_FASE[e.fase].toLowerCase()}</Text>
            <Text style={s.texto}>
              {e.diasParaRegla != null ? (e.diasParaRegla <= 1 ? 'La regla podría empezar mañana.' : `Próxima regla en unos ${e.diasParaRegla} días (${fechaCorta(e.proxima!)}).`) : ''}
            </Text>
            <Text style={s.suave}>{CONSEJO_FASE[e.fase]}</Text>
          </>
        ) : (
          <Text style={s.texto}>Marcá el primer día de tu última regla para empezar.</Text>
        )}
      </Tarjeta>

      <Tarjeta estilo={{ gap: 8 }}>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          <Text style={s.texto} onPress={() => moverMes(-1)}>‹</Text>
          <Text style={[s.texto, { fontWeight: '600' }]}>{MESES[m - 1]} {anio}</Text>
          <Text style={s.texto} onPress={() => moverMes(1)}>›</Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {['D', 'L', 'M', 'X', 'J', 'V', 'S'].map(x => (
            <Text key={x} style={[s.suave, { flex: 1, textAlign: 'center' }]}>{x}</Text>
          ))}
        </View>
        {Array.from({ length: Math.ceil(celdas.length / 7) }, (_, sem) => celdas.slice(sem * 7, sem * 7 + 7)).map((semana, sem) => (
        <View key={sem} style={{ flexDirection: 'row' }}>
          {[...semana, ...Array<string | null>(7 - semana.length).fill(null)].map((f, j) => {
            const i = sem * 7 + j;
            const tipo = f ? tipoDia(f, datos.ciclo, e, hoy) : null;
            return (
              <Pressable
                key={f ?? `v${i}`}
                disabled={!f || f > hoy}
                onPress={() => f && setFecha(f)}
                style={{ flex: 1, aspectRatio: 1, padding: 2 }}
              >
                {f ? (
                  <View style={{ flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: tipo ? COLOR_TIPO[tipo] : 'transparent', borderWidth: f === fecha ? 2 : 0, borderColor: colores.texto }}>
                    <Text style={[s.texto, { fontSize: 13, opacity: f > hoy ? 0.5 : 1, fontWeight: f === hoy ? '700' : '400' }]}>{Number(f.slice(8))}</Text>
                    {datos.ciclo[f]?.sintomas.length ? <View style={{ position: 'absolute', bottom: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: colores.grasa }} /> : null}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        ))}
        <View style={[s.fila, { flexWrap: 'wrap', gap: 10 }]}>
          {[['Regla', colores.regla], ['Prevista', COLOR_TIPO.prevista], ['Días fértiles', COLOR_TIPO.fertil], ['Ovulación estimada', colores.fertil]].map(([t, c]) => (
            <View key={t} style={[s.fila, { gap: 4 }]}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />
              <Text style={s.suave}>{t}</Text>
            </View>
          ))}
        </View>
      </Tarjeta>

      <TituloSeccion texto={fechaLarga(fecha)} />
      <Tarjeta estilo={{ gap: 10 }}>
        <Text style={s.suave}>Flujo</Text>
        <View style={[s.fila, { flexWrap: 'wrap' }]}>
          {FLUJOS.map(x => <Pastilla key={x.t} texto={x.t} activa={dia.flujo === x.v} alPresionar={() => guardarDia({ flujo: x.v })} />)}
        </View>
        <Text style={s.suave}>Síntomas</Text>
        <View style={[s.fila, { flexWrap: 'wrap' }]}>
          {SINTOMAS.map(x => (
            <Pastilla key={x} texto={x} activa={dia.sintomas.includes(x)} alPresionar={() => guardarDia({ sintomas: dia.sintomas.includes(x) ? dia.sintomas.filter(y => y !== x) : [...dia.sintomas, x] })} />
          ))}
        </View>
        <TextInput
          placeholder="Nota (opcional)"
          placeholderTextColor={colores.textoSuave}
          value={dia.nota ?? ''}
          onChangeText={nota => guardarDia({ nota })}
          style={{ backgroundColor: colores.tarjetaAlta, color: colores.texto, borderRadius: 10, padding: 10 }}
        />
        {dia.deSalud ? <Text style={s.suave}>Copiado de Apple Salud.</Text> : null}
      </Tarjeta>

      <TituloSeccion texto="Tus ciclos" />
      <Tarjeta estilo={{ gap: 6 }}>
        <Text style={s.texto}>Ciclo promedio: {e.duracionCiclo} días · Regla: {e.duracionRegla} días</Text>
        {e.irregular ? <Text style={s.suave}>Tus ciclos varían más de 7 días entre sí, así que las fechas previstas son menos precisas.</Text> : null}
        {e.historial.slice(-6).reverse().map(h => (
          <View key={h.inicio} style={[s.fila, { justifyContent: 'space-between' }]}>
            <Text style={s.suave}>Desde {fechaCorta(h.inicio)}</Text>
            <Text style={s.texto}>{h.dias} días · regla {h.regla}</Text>
          </View>
        ))}
        {!e.historial.length ? <Text style={s.suave}>Con dos reglas registradas se calcula tu ciclo real; mientras tanto se usan {a.duracionCiclo} días.</Text> : null}
      </Tarjeta>

      <Tarjeta estilo={{ gap: 10 }}>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          <Text style={s.texto}>Compartir la fase con mi pareja</Text>
          <Interruptor value={datos.ajustes.compartir.ciclo === true} onValueChange={v => guardarAjustes({ compartir: { ...datos.ajustes.compartir, ciclo: v } })} />
        </View>
        <Text style={s.suave}>Solo la fase y los días para la regla. Nunca los síntomas ni las notas.</Text>
        <Text style={s.suave} onPress={() => router.push('/privacidad')}>Ver todo lo que comparto ›</Text>
      </Tarjeta>

      <Text style={[s.suave, { textAlign: 'center' }]}>
        Las fechas previstas son estimaciones y no sirven como método anticonceptivo. Si tenés dudas sobre tu ciclo, consultá a tu médico.
      </Text>
      <Text style={[s.suave, { textAlign: 'center' }]} onPress={() => guardarAjustes({ ciclo: { ...a, activo: false } })}>Apagar el seguimiento</Text>
    </ScrollView>
  );
}

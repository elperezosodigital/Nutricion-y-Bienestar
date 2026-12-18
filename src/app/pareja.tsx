import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { Anillos } from '../components/graficas';
import { Boton, Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { estadisticas, resumenesDiarios, type EstadisticasPeriodo, type ResumenDia } from '../lib/estadisticas';
import { desdeFecha, hoy, sumarDias } from '../lib/fechas';
import { horasMin, miles } from '../lib/formato';
import { animosRecibidos, guardarMiPerfil, mandarAnimo, perfilPareja, resumenesDe, sesionActual, type PerfilNube } from '../lib/nube';
import { PreguntaCompartir } from '../components/preguntaCompartir';
import { NOMBRE_FASE, type Fase } from '../lib/ciclo';
import { ANIMOS, misionSemanal, PROTECTORES_POR_MES, rachaPareja } from '../lib/pareja';
import type { CategoriaCompartir } from '../lib/privacidad';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { peso, pesoEntero } from '../lib/unidades';

const RANGOS = [
  ['1S', 7],
  ['1M', 30],
  ['3M', 90],
] as const;

const INICIALES = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const cerroMoverR = (x?: ResumenDia) => !!x && x.mover != null && !!x.moverMeta && x.mover >= x.moverMeta;
const avancesDe = (x?: ResumenDia): [number, number, number] => {
  const r = (v: number | null | undefined, m: number | null | undefined) => (v != null && m ? v / m : 0);
  return [r(x?.mover, x?.moverMeta), r(x?.ejercicioMin, x?.ejercicioMeta), r(x?.dePie, x?.dePieMeta)];
};
const promedioDe = (v: (number | null)[]) => {
  const n = v.filter((x): x is number => x != null);
  return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null;
};

const COLOR_YO = colores.calorias;
const COLOR_PAREJA = colores.grasa;

/** Rellena los días sin datos para que los promedios cuenten el periodo completo. */
function completar(dias: ResumenDia[], desde: string, hasta: string): ResumenDia[] {
  const porFecha = new Map(dias.map(d => [d.fecha, d]));
  const lista: ResumenDia[] = [];
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
    lista.push(porFecha.get(f) ?? { fecha: f, kcal: null, proteina: null, grasa: null, carbos: null, pesoTendencia: null, pasos: null, suenoMin: null, kcalActivas: null, mover: null, moverMeta: null, ejercicioMin: null, ejercicioMeta: null, dePie: null, dePieMeta: null, entrenos: null, recuperacion: null });
  }
  return lista;
}

/** Dos líneas de peso tendencia, cada una con su propia escala (pesos distintos). */
function DosLineas({ a, b, ancho }: { a: number[]; b: number[]; ancho: number }) {
  const alto = 120;
  const linea = (v: number[]) => {
    if (v.length < 2) return '';
    const min = Math.min(...v), max = Math.max(...v), r = max - min || 1;
    return v.map((x, i) => `${(i / (v.length - 1)) * (ancho - 8) + 4},${alto - 6 - ((x - min) / r) * (alto - 12)}`).join(' ');
  };
  return (
    <Svg width={ancho} height={alto}>
      {a.length > 1 ? <Polyline points={linea(a)} fill="none" stroke={COLOR_YO} strokeWidth={2} /> : null}
      {b.length > 1 ? <Polyline points={linea(b)} fill="none" stroke={COLOR_PAREJA} strokeWidth={2} /> : null}
    </Svg>
  );
}

function Fila({ nombre, a, b, formato, privado }: { nombre: string; a: number | null; b: number | null; formato: (n: number) => string; privado?: boolean }) {
  return (
    <View style={[s.fila, { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colores.borde }]}>
      <Text style={[s.texto, { flex: 1.3 }]}>{nombre}</Text>
      <Text style={[s.texto, { flex: 1, textAlign: 'right', color: COLOR_YO, fontWeight: '600' }]}>{a != null ? formato(a) : '—'}</Text>
      <Text style={[s.texto, { flex: 1, textAlign: 'right', color: COLOR_PAREJA, fontWeight: '600' }]}>{privado ? 'Privado' : b != null ? formato(b) : '—'}</Text>
    </View>
  );
}

export default function Pareja() {
  const { datos } = useDatos();
  const ancho = useWindowDimensions().width - 64;
  const [rango, setRango] = useState<(typeof RANGOS)[number][0]>('1S');
  const dias = RANGOS.find(r => r[0] === rango)![1];
  const [estado, setEstado] = useState<'cargando' | 'sinCuenta' | 'sinPareja' | 'listo' | 'error'>('cargando');
  const [pareja, setPareja] = useState<PerfilNube | null>(null);
  const [suyos, setSuyos] = useState<ResumenDia[]>([]);
  const [mensaje, setMensaje] = useState('');
  const [yoId, setYoId] = useState('');
  const [recibidos, setRecibidos] = useState<{ id: number; tipo: string; creado: string }[]>([]);
  const [enviado, setEnviado] = useState('');

  const desde = sumarDias(hoy(), -(dias - 1));
  const desde60 = desde < sumarDias(hoy(), -59) ? desde : sumarDias(hoy(), -59);
  const mios60 = resumenesDiarios(datos, desde60, hoy());
  const mios = mios60.filter(x => x.fecha >= desde);

  const cargar = useCallback(async () => {
    setEstado('cargando');
    try {
      if (!(await sesionActual())) return setEstado('sinCuenta');
      const yo = await guardarMiPerfil(datos.perfil.nombre);
      if (!yo.pareja_id) return setEstado('sinPareja');
      setYoId(yo.id);
      animosRecibidos(yo.id, sumarDias(hoy(), -7)).then(setRecibidos).catch(() => undefined);
      setPareja(await perfilPareja(yo.pareja_id));
      // Se piden al menos 60 días para la racha.
      const desdeCarga = desde < sumarDias(hoy(), -59) ? desde : sumarDias(hoy(), -59);
      setSuyos(completar(await resumenesDe(yo.pareja_id, desdeCarga, hoy()), desdeCarga, hoy()));
      setEstado('listo');
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : '');
      setEstado('error');
    }
  }, [datos.perfil.nombre, desde]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (estado === 'cargando') return <ActivityIndicator style={{ marginTop: 40 }} color={colores.principal} />;
  if (estado !== 'listo') {
    return (
      <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
        <Tarjeta estilo={{ gap: 10 }}>
          <Text style={s.texto}>
            {estado === 'sinCuenta' ? 'Entrá con tu correo para comparar tu progreso con tu pareja.' : estado === 'sinPareja' ? 'Todavía no estás unido con tu pareja.' : `No se pudo cargar: ${mensaje}`}
          </Text>
          <Boton texto={estado === 'error' ? 'Reintentar' : 'Ir a Cuenta y pareja'} alPresionar={() => (estado === 'error' ? cargar() : router.push('/cuenta'))} />
        </Tarjeta>
      </ScrollView>
    );
  }

  const a: EstadisticasPeriodo = estadisticas(mios);
  const suyosRango = suyos.filter(x => x.fecha >= desde);
  const b: EstadisticasPeriodo = estadisticas(suyosRango);
  const comp = new Set(pareja?.comparte ?? []);
  const priv = (k: CategoriaCompartir) => !comp.has(k);
  const racha = rachaPareja(mios60, suyos, hoy());
  const yoEnRacha = datos.ajustes.compartir.racha === true;
  const kg = (n: number) => peso(n, { signo: true });
  const nombreYo = datos.perfil.nombre || 'Yo';
  const nombrePareja = pareja?.nombre || 'Pareja';
  // Reto: lunes de esta semana a domingo.
  const lunes = sumarDias(hoy(), -((desdeFecha(hoy()).getDay() + 6) % 7));
  const semanaReto = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const juntos = (f: string) => cerroMoverR(mios.find(x => x.fecha === f)) && cerroMoverR(suyos.find(x => x.fecha === f));
  const diasJuntos = semanaReto.filter(f => f <= hoy() && juntos(f)).length;
  let rachaJuntos = 0;
  for (let f = juntos(hoy()) ? hoy() : sumarDias(hoy(), -1); f >= desde && juntos(f); f = sumarDias(f, -1)) rachaJuntos++;
  const puntos = (l: ResumenDia[]) => {
    const dias7 = l.filter(x => x.fecha >= lunes && x.moverMeta);
    return dias7.length ? Math.round(dias7.reduce((t, x) => t + (x.mover ?? 0) / (x.moverMeta as number), 0) / dias7.length * 100) : 0;
  };
  const puntosYo = puntos(mios), puntosElla = puntos(suyos);

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <View style={[s.fila, { backgroundColor: colores.tarjetaAlta, borderRadius: 999, padding: 3 }]}>
        {RANGOS.map(([r]) => (
          <Pastilla key={r} texto={r} activa={rango === r} alPresionar={() => setRango(r)} />
        ))}
      </View>

      <PreguntaCompartir />

      {recibidos.length ? (
        <Tarjeta estilo={{ gap: 4, borderWidth: 1, borderColor: COLOR_PAREJA }}>
          <Text style={[s.texto, { fontWeight: '600' }]}>{nombrePareja} te mandó ánimos</Text>
          <Text style={{ fontSize: 26 }}>{recibidos.slice(0, 8).map(x => ANIMOS.find(a => a.tipo === x.tipo)?.emoji ?? '👏').join(' ')}</Text>
        </Tarjeta>
      ) : null}

      <TituloSeccion texto="Racha de pareja" />
      <Tarjeta estilo={{ gap: 8 }}>
        {yoEnRacha && !priv('racha') ? (
          <>
            <Text style={[s.texto, { fontSize: 28, fontWeight: '700' }]}>🔥 {racha.dias} {racha.dias === 1 ? 'día' : 'días'}</Text>
            <Text style={s.suave}>
              Cuenta cada día en que los dos registran comida o hacen 10 minutos de ejercicio.
              {racha.hoyListo ? ' Hoy ya cuenta.' : ' Hoy todavía falta.'} Protectores libres: {racha.protectoresLibres} de {PROTECTORES_POR_MES} este mes (un mal día no rompe la racha).
            </Text>
            {(() => {
              const m = misionSemanal(mios60, suyos, lunes);
              return (
                <View style={{ gap: 6, marginTop: 6 }}>
                  <Text style={[s.texto, { fontWeight: '600' }]}>Misión de la semana: {m.meta} minutos de ejercicio entre los dos</Text>
                  <View style={{ height: 10, borderRadius: 5, backgroundColor: colores.tarjetaAlta, flexDirection: 'row', overflow: 'hidden' }}>
                    <View style={{ width: `${Math.min(100, (m.yo / m.meta) * 100)}%`, backgroundColor: COLOR_YO }} />
                    <View style={{ width: `${Math.min(100 - Math.min(100, (m.yo / m.meta) * 100), (m.ella / m.meta) * 100)}%`, backgroundColor: COLOR_PAREJA }} />
                  </View>
                  <Text style={s.suave}>
                    {m.lograda ? '¡Misión cumplida! ' : `Faltan ${m.meta - m.total} min. `}
                    {nombreYo}: {m.yo} min · {nombrePareja}: {m.ella} min
                  </Text>
                </View>
              );
            })()}
          </>
        ) : (
          <Text style={s.suave}>
            {!yoEnRacha ? 'Activá “Racha y misión de pareja” en Qué comparto para empezar una racha juntos.' : `${nombrePareja} todavía no activó la racha de pareja.`}
          </Text>
        )}
        <View style={[s.fila, { gap: 8, flexWrap: 'wrap' }]}>
          {ANIMOS.map(x => (
            <Pastilla
              key={x.tipo}
              texto={`${x.emoji} ${x.texto}`}
              activa={enviado === x.tipo}
              alPresionar={() => {
                if (!pareja) return;
                setEnviado(x.tipo);
                mandarAnimo(yoId, pareja.id, x.tipo).catch(() => setEnviado(''));
              }}
            />
          ))}
        </View>
        {enviado ? <Text style={s.suave}>Enviado. {nombrePareja} lo ve al abrir la app.</Text> : null}
      </Tarjeta>

      {!priv('ciclo') && suyos[suyos.length - 1]?.cicloFase ? (
        <Tarjeta estilo={{ gap: 4 }}>
          <Text style={[s.texto, { fontWeight: '600' }]}>Ciclo de {nombrePareja}</Text>
          <Text style={s.suave}>
            Fase {NOMBRE_FASE[suyos[suyos.length - 1].cicloFase as Fase]?.toLowerCase()}
            {suyos[suyos.length - 1].cicloDiasRegla != null ? ` · regla en unos ${suyos[suyos.length - 1].cicloDiasRegla} días` : ''}
          </Text>
        </Tarjeta>
      ) : null}

      <Boton texto="Resumen del año de los dos" secundario alPresionar={() => router.push('/anio')} />

      <Tarjeta estilo={{ paddingVertical: 4 }}>
        <View style={[s.fila, { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colores.borde }]}>
          <Text style={[s.suave, { flex: 1.3 }]}>Últimos {dias} días</Text>
          <Text style={[s.texto, { flex: 1, textAlign: 'right', color: COLOR_YO, fontWeight: '700' }]} numberOfLines={1}>{nombreYo}</Text>
          <Text style={[s.texto, { flex: 1, textAlign: 'right', color: COLOR_PAREJA, fontWeight: '700' }]} numberOfLines={1}>{nombrePareja}</Text>
        </View>
        <Fila nombre="Días registrados" a={a.diasRegistrados} b={b.diasRegistrados} formato={n => `${n}/${dias}`} privado={priv('comida')} />
        <Fila nombre="Calorías promedio" a={a.kcal} b={b.kcal} formato={miles} privado={priv('comida')} />
        <Fila nombre="Proteína promedio" a={a.proteina} b={b.proteina} formato={n => `${n} g`} privado={priv('comida')} />
        <Fila nombre="Peso tendencia" a={a.pesoFin} b={b.pesoFin} formato={n => peso(n)} privado={priv('peso')} />
        <Fila nombre="Cambio de peso" a={a.cambioPeso} b={b.cambioPeso} formato={kg} privado={priv('peso')} />
        <Fila nombre="Pasos al día" a={a.pasos} b={b.pasos} formato={miles} privado={priv('actividad')} />
        <Fila nombre="Calorías activas" a={a.kcalActivas} b={b.kcalActivas} formato={miles} privado={priv('actividad')} />
        <Fila nombre="Sueño" a={a.suenoMin} b={b.suenoMin} formato={horasMin} privado={priv('sueno')} />
        <Fila nombre="Días con Moverse cerrado" a={mios.filter(cerroMoverR).length} b={suyosRango.filter(cerroMoverR).length} formato={n => `${n}/${dias}`} privado={priv('actividad')} />
        <Fila nombre="Entrenamientos" a={mios.reduce((t, x) => t + (x.entrenos ?? 0), 0)} b={suyosRango.reduce((t, x) => t + (x.entrenos ?? 0), 0)} formato={n => `${n}`} privado={priv('entrenos')} />
        <Fila nombre="Recuperación promedio" a={promedioDe(mios.map(x => x.recuperacion))} b={promedioDe(suyosRango.map(x => x.recuperacion))} formato={n => `${Math.round(n)}`} privado={priv('recuperacion')} />
      </Tarjeta>

      <TituloSeccion texto="Hoy" />
      <Tarjeta estilo={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        {[
          [nombreYo, mios[mios.length - 1], COLOR_YO],
          [nombrePareja, suyos[suyos.length - 1], COLOR_PAREJA],
        ].map(([n, r, c]) => {
          const x = r as ResumenDia | undefined;
          return (
            <View key={n as string} style={{ alignItems: 'center', gap: 6 }}>
              <Anillos avances={avancesDe(x)} tam={96} />
              <Text style={{ color: c as string, fontWeight: '700' }}>{n as string}</Text>
              <Text style={s.suave}>
                {x?.mover ?? '—'} kcal · {x?.ejercicioMin ?? '—'} min · {x?.dePie ?? '—'} h
              </Text>
              {x?.recuperacion != null ? <Text style={s.suave}>Recuperación {x.recuperacion}</Text> : null}
            </View>
          );
        })}
      </Tarjeta>

      <TituloSeccion texto="Reto de la semana" />
      <Tarjeta estilo={{ gap: 8 }}>
        <Text style={s.texto}>Cerrar los dos el anillo Moverse todos los días, de lunes a domingo.</Text>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          {semanaReto.map(f => {
            const yo = mios.find(x => x.fecha === f), ella = suyos.find(x => x.fecha === f);
            const ambos = cerroMoverR(yo) && cerroMoverR(ella);
            const futuro = f > hoy();
            return (
              <View key={f} style={{ alignItems: 'center', gap: 4 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: ambos ? colores.carbos : colores.tarjetaAlta, alignItems: 'center', justifyContent: 'center', opacity: futuro ? 0.4 : 1 }}>
                  <Text style={{ color: ambos ? '#121212' : colores.textoSuave, fontWeight: '700' }}>{ambos ? '✓' : cerroMoverR(yo) || cerroMoverR(ella) ? '½' : ''}</Text>
                </View>
                <Text style={s.suave}>{INICIALES[desdeFecha(f).getDay()]}</Text>
              </View>
            );
          })}
        </View>
        <Text style={s.suave}>
          {diasJuntos} de {semanaReto.filter(f => f <= hoy()).length} días juntos · racha en pareja: {rachaJuntos} {rachaJuntos === 1 ? 'día' : 'días'}
        </Text>
        <Text style={[s.texto, { fontWeight: '600' }]}>
          {puntosYo === puntosElla ? 'Van empatados esta semana.' : `Esta semana va ganando ${puntosYo > puntosElla ? nombreYo : nombrePareja} (${Math.max(puntosYo, puntosElla)} % contra ${Math.min(puntosYo, puntosElla)} % de Moverse).`}
        </Text>
      </Tarjeta>

      <TituloSeccion texto="Tendencia de peso" />
      <Tarjeta estilo={{ gap: 8 }}>
        <DosLineas a={mios.filter(x => x.pesoTendencia != null).map(x => x.pesoTendencia as number)} b={suyos.filter(x => x.pesoTendencia != null).map(x => x.pesoTendencia as number)} ancho={ancho} />
        <Text style={s.suave}>Cada línea usa su propia escala, para comparar la forma de la tendencia.</Text>
      </Tarjeta>
      <Text style={[s.suave, { textAlign: 'center' }]}>Los datos de {nombrePareja} se actualizan cuando abre la app.</Text>
    </ScrollView>
  );
}

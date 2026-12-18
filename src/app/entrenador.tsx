import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Boton, s, Tarjeta, TituloSeccion } from '../components/ui';
import { buscarEjercicio, fmtKg } from '../lib/ejercicios';
import { miles } from '../lib/formato';
import { fechaCorta, hoy } from '../lib/fechas';
import { iaDisponible, pedirConsejos, type Consejo } from '../lib/ia';
import { metaDelDia } from '../lib/metaEntreno';
import { planificador } from '../lib/planificar';
import { colorRecuperacion, recuperacion } from '../lib/recuperacion';
import { datosParaEntrenador, resumenSemana } from '../lib/semana';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { peso, pesoEntero } from '../lib/unidades';

const ICONO: Record<Consejo['area'], keyof typeof Ionicons.glyphMap> = {
  comida: 'restaurant',
  entreno: 'barbell',
  descanso: 'moon',
  cuerpo: 'body',
};

/** Entrenador: recuperación de hoy, próximos pesos sugeridos y consejos con IA. */
export default function Entrenador() {
  const { datos, guardarAjustes } = useDatos();
  const h = hoy();
  const rec = recuperacion(datos, h);
  const meta = metaDelDia(datos, h);
  const sem = useMemo(() => resumenSemana(datos, h), [datos, h]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const consejo = datos.ajustes.ultimoConsejo;

  // La rutina que toca: la que hace más tiempo que no se hace.
  const siguiente = useMemo(() => {
    const ultima = (id: string) => datos.sesiones.filter(x => x.rutinaId === id && x.fin).map(x => x.fecha).sort().pop() ?? '';
    return [...datos.rutinas].filter(r => r.ejercicios.length).sort((a, b) => ultima(a.id).localeCompare(ultima(b.id)))[0] ?? null;
  }, [datos.rutinas, datos.sesiones]);
  const plan = useMemo(() => (siguiente ? planificador(datos, siguiente) : null), [datos, siguiente]);

  const pedir = async () => {
    setCargando(true);
    setError(null);
    try {
      const r = await pedirConsejos(datosParaEntrenador(datos, h));
      guardarAjustes({ ultimoConsejo: { ...r, fecha: h } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo conectar.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40 }]}>
      <TituloSeccion texto="Hoy" />
      <Tarjeta estilo={{ gap: 8 }}>
        {rec ? (
          <View style={[s.fila, { gap: 12 }]}>
            <Text style={{ color: colorRecuperacion(rec.nivel), fontSize: 32, fontWeight: '800' }}>{rec.puntaje}</Text>
            <Text style={[s.texto, { flex: 1 }]}>{rec.mensaje}</Text>
          </View>
        ) : (
          <Text style={s.suave}>Con el sueño y el pulso del Apple Watch te digo si hoy toca darle duro o suave.</Text>
        )}
        <Text style={s.suave}>
          Meta de hoy: {miles(meta.meta.kcal)} kcal y {Math.round(meta.meta.proteina)} g de proteína.{meta.motivo ? ` ${meta.motivo}.` : ''}
        </Text>
      </Tarjeta>

      {siguiente && plan ? (
        <>
          <TituloSeccion texto={`Te toca: ${siguiente.nombre}`} accion="Empezar" alPresionar={() => router.push({ pathname: '/preparar', params: { id: siguiente.id } })} />
          <Tarjeta estilo={{ gap: 8 }}>
            {siguiente.ejercicios.slice(0, 6).map((er, i) => {
              const p = plan(er);
              const primera = p.series[0];
              return (
                <View key={i} style={{ gap: 2 }}>
                  <Text style={s.texto}>
                    {buscarEjercicio(er.ejercicioId, datos.misEjercicios).nombre}
                    {primera && primera.kg ? <Text style={{ color: colores.carbos }}>{`  ${peso(primera.kg)} × ${primera.reps}`}</Text> : null}
                  </Text>
                  {p.sugerencia ? <Text style={s.suave}>{p.sugerencia}</Text> : null}
                </View>
              );
            })}
          </Tarjeta>
        </>
      ) : null}

      <TituloSeccion texto="Esta semana" accion="Resumen" alPresionar={() => router.push('/resumen-semanal')} />
      <Tarjeta estilo={{ gap: 6 }}>
        {[...sem.pendientes.slice(0, 3)].map((x, i) => (
          <View key={i} style={[s.fila, { alignItems: 'flex-start' }]}>
            <Ionicons name="arrow-forward-circle" size={18} color={colores.grasa} />
            <Text style={[s.texto, { flex: 1 }]}>{x}</Text>
          </View>
        ))}
        {sem.logros.slice(0, 2).map((x, i) => (
          <View key={`l${i}`} style={[s.fila, { alignItems: 'flex-start' }]}>
            <Ionicons name="checkmark-circle" size={18} color={colores.carbos} />
            <Text style={[s.texto, { flex: 1 }]}>{x}</Text>
          </View>
        ))}
      </Tarjeta>

      <TituloSeccion texto="Entrenador con IA" />
      {consejo ? (
        <Tarjeta estilo={{ gap: 12 }}>
          <Text style={s.suave}>Consejos del {fechaCorta(consejo.fecha)}</Text>
          <Text style={s.texto}>{consejo.resumen}</Text>
          {consejo.consejos.map((c, i) => (
            <View key={i} style={[s.fila, { alignItems: 'flex-start', gap: 10 }]}>
              <Ionicons name={ICONO[c.area] ?? 'bulb'} size={20} color={colores.calorias} />
              <View style={{ flex: 1 }}>
                <Text style={[s.texto, { fontWeight: '700' }]}>{c.titulo}</Text>
                <Text style={s.suave}>{c.detalle}</Text>
              </View>
            </View>
          ))}
        </Tarjeta>
      ) : null}
      {iaDisponible() ? (
        <>
          {cargando ? <ActivityIndicator color={colores.texto} /> : <Boton texto={consejo ? 'Pedir consejos nuevos' : 'Pedir consejos de la semana'} alPresionar={pedir} />}
          {error ? <Text style={{ color: colores.mover }}>{error}</Text> : null}
          <Text style={[s.suave, { fontSize: 12 }]}>Se mandan solo los números de tu semana (comida, sueño, pasos y series del gym), sin tu nombre ni fotos.</Text>
        </>
      ) : (
        <Text style={s.suave}>La IA todavía no está configurada en esta copia de la app.</Text>
      )}
    </ScrollView>
  );
}

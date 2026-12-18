import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Boton, Interruptor, Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { adaptarRutina, alternativas, disponible, ES_MAQUINA } from '../lib/equipo';
import { buscarEjercicio, EJERCICIOS_BASE, EQUIPOS, GRUPOS } from '../lib/ejercicios';
import { nuevoId } from '../lib/fechas';
import { planificador } from '../lib/planificar';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { Equipo, PerfilGym } from '../lib/types';

const TIPOS = Object.keys(EQUIPOS) as Equipo[];

/** Antes de empezar una rutina: dónde entrenás hoy y qué máquinas hay. */
export default function Preparar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { datos, guardarAjustes, empezarSesion } = useDatos();
  const r = datos.rutinas.find(x => x.id === id);
  const gyms = datos.ajustes.gyms;
  const gym = gyms.find(g => g.id === datos.ajustes.gymActual) ?? gyms[0];
  const [elegidos, setElegidos] = useState<Record<string, string>>({});
  const [todasMaquinas, setTodasMaquinas] = useState(false);
  const [nombreNuevo, setNombreNuevo] = useState<string | null>(null);
  const propios = datos.misEjercicios;
  const ej = (eid: string) => buscarEjercicio(eid, propios);

  const cambiarGym = (g: PerfilGym) => guardarAjustes({ gyms: gyms.map(x => (x.id === g.id ? g : x)) });
  const alternarEquipo = (t: Equipo) =>
    cambiarGym({ ...gym, equipos: gym.equipos.includes(t) ? gym.equipos.filter(x => x !== t) : [...gym.equipos, t] });
  const alternarMaquina = (eid: string) =>
    cambiarGym({ ...gym, sinMaquinas: gym.sinMaquinas.includes(eid) ? gym.sinMaquinas.filter(x => x !== eid) : [...gym.sinMaquinas, eid] });

  const maquinasRutina = useMemo(
    () => (r ? [...new Set(r.ejercicios.map(x => x.ejercicioId))].map(ej).filter(ES_MAQUINA) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [r, propios],
  );
  const otrasMaquinas = useMemo(
    () => [...EJERCICIOS_BASE, ...propios].filter(x => ES_MAQUINA(x) && !maquinasRutina.some(m => m.id === x.id)),
    [propios, maquinasRutina],
  );

  if (!r) {
    return (
      <View style={[s.pantalla, { padding: 16 }]}>
        <Text style={s.texto}>No se encontró la rutina.</Text>
      </View>
    );
  }

  const usados = r.ejercicios.map(x => x.ejercicioId);
  const { rutina: adaptada, cambios } = adaptarRutina(r, gym, ej, propios, elegidos);

  const empezar = () => {
    empezarSesion(adaptada, planificador(datos, adaptada), gym.nombre);
    router.replace('/entrenar');
  };

  const crearLugar = () => {
    const nombre = (nombreNuevo ?? '').trim();
    if (!nombre) return setNombreNuevo(null);
    const nuevo: PerfilGym = { id: nuevoId(), nombre, equipos: ['mancuernas', 'pesoCorporal'], sinMaquinas: [] };
    guardarAjustes({ gyms: [...gyms, nuevo], gymActual: nuevo.id });
    setNombreNuevo(null);
  };

  const filaMaquina = (m: { id: string; nombre: string; equipo: Equipo }) => {
    const hay = gym.equipos.includes(m.equipo) && !gym.sinMaquinas.includes(m.id);
    return (
      <View key={m.id} style={[s.fila, { justifyContent: 'space-between', paddingVertical: 4 }]}>
        <Text style={[s.texto, { flex: 1, color: gym.equipos.includes(m.equipo) ? colores.texto : colores.textoSuave }]}>{m.nombre}</Text>
        <Interruptor value={hay} disabled={!gym.equipos.includes(m.equipo)} onValueChange={() => alternarMaquina(m.id)} />
      </View>
    );
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40 }]}>
      <Text style={[s.texto, { fontSize: 20, fontWeight: '700' }]}>{r.nombre}</Text>
      <Text style={s.suave}>Antes de empezar, decime dónde entrenás hoy y qué hay disponible. Lo que falte lo cambio por un ejercicio parecido.</Text>

      <TituloSeccion texto="¿Dónde entrenás hoy?" />
      <View style={[s.fila, { flexWrap: 'wrap' }]}>
        {gyms.map(g => (
          <Pastilla key={g.id} texto={`${g.viaje ? '✈️ ' : ''}${g.nombre}`} activa={g.id === gym.id} alPresionar={() => { setElegidos({}); guardarAjustes({ gymActual: g.id }); }} />
        ))}
        <Pastilla texto="+ Otro lugar" activa={false} alPresionar={() => setNombreNuevo('')} />
      </View>
      {nombreNuevo !== null ? (
        <Tarjeta estilo={{ gap: 8 }}>
          <TextInput
            autoFocus
            value={nombreNuevo}
            onChangeText={setNombreNuevo}
            onSubmitEditing={crearLugar}
            placeholder="Ej.: Hotel, casa, gym de la oficina"
            placeholderTextColor={colores.textoSuave}
            style={[s.texto, { paddingVertical: 8 }]}
          />
          <Boton texto="Guardar lugar" alPresionar={crearLugar} />
        </Tarjeta>
      ) : null}
      {gym.viaje ? (
        <Text style={s.suave}>Modo viaje: marcá solo lo que tengas en el hotel o donde estés. Lo demás se reemplaza.</Text>
      ) : null}

      <TituloSeccion texto="Equipo disponible" />
      <View style={[s.fila, { flexWrap: 'wrap' }]}>
        {TIPOS.map(t => (
          <Pastilla key={t} texto={EQUIPOS[t]} activa={t === 'pesoCorporal' || gym.equipos.includes(t)} alPresionar={() => t !== 'pesoCorporal' && alternarEquipo(t)} />
        ))}
      </View>

      {maquinasRutina.length ? (
        <>
          <TituloSeccion texto="Máquinas de esta rutina" />
          <Tarjeta estilo={{ gap: 2 }}>
            <Text style={[s.suave, { marginBottom: 4 }]}>Apagá las que no hay o están ocupadas. Me acuerdo para la próxima vez en este lugar.</Text>
            {maquinasRutina.map(filaMaquina)}
          </Tarjeta>
        </>
      ) : null}
      <Pressable onPress={() => setTodasMaquinas(v => !v)} style={[s.fila, { paddingVertical: 8 }]}>
        <Ionicons name={todasMaquinas ? 'chevron-down' : 'chevron-forward'} size={16} color={colores.textoSuave} />
        <Text style={s.suave}>Todas las máquinas de {gym.nombre}</Text>
      </Pressable>
      {todasMaquinas ? <Tarjeta estilo={{ gap: 2 }}>{otrasMaquinas.map(filaMaquina)}</Tarjeta> : null}

      <TituloSeccion texto="Tu rutina para hoy" />
      {r.ejercicios.map((er, i) => {
        const e = ej(er.ejercicioId);
        if (disponible(e, gym)) {
          return (
            <Tarjeta key={i} estilo={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name="checkmark-circle" size={20} color={colores.carbos} />
              <View style={{ flex: 1 }}>
                <Text style={s.texto}>{e.nombre}</Text>
                <Text style={s.suave}>{er.series} × {er.repsMin}–{er.repsMax} · {EQUIPOS[e.equipo]}</Text>
              </View>
            </Tarjeta>
          );
        }
        const alts = alternativas(e, gym, propios, usados);
        const cambio = cambios.find(c => c.de === er.ejercicioId);
        return (
          <Tarjeta key={i} estilo={{ gap: 8, borderWidth: 1, borderColor: colores.grasa }}>
            <View style={[s.fila]}>
              <Ionicons name="swap-horizontal" size={20} color={colores.grasa} />
              <View style={{ flex: 1 }}>
                <Text style={[s.texto, { textDecorationLine: 'line-through', color: colores.textoSuave }]}>{e.nombre}</Text>
                <Text style={s.suave}>No hay {EQUIPOS[e.equipo].toLowerCase()} · {GRUPOS[e.grupo]}</Text>
              </View>
            </View>
            {alts.length ? (
              <View style={[s.fila, { flexWrap: 'wrap' }]}>
                {alts.map(a => (
                  <Pastilla key={a.id} texto={a.nombre} activa={cambio?.a === a.id} alPresionar={() => setElegidos(x => ({ ...x, [er.ejercicioId]: a.id }))} />
                ))}
              </View>
            ) : (
              <Text style={s.suave}>No hay reemplazo con este equipo; hoy se salta.</Text>
            )}
          </Tarjeta>
        );
      })}

      <Boton texto={cambios.length ? `Empezar con ${cambios.length} cambio${cambios.length > 1 ? 's' : ''}` : 'Empezar'} deshabilitado={!adaptada.ejercicios.length} alPresionar={empezar} />
      <Text style={[s.suave, { textAlign: 'center' }]}>Tu rutina guardada no cambia; los reemplazos son solo para hoy.</Text>
    </ScrollView>
  );
}

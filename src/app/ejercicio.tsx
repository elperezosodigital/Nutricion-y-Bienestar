import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Barras } from '../components/graficas';
import { Boton, Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { buscarEjercicio, volumenSesion } from '../lib/ejercicios';
import { desdeFecha, fechaLarga, hoy, nuevoId } from '../lib/fechas';
import { miles } from '../lib/formato';
import { historialCompleto, kcalItem, minutosItem, semanaEjercicio, type ItemHistorial } from '../lib/resumenEjercicio';
import { planificador } from '../lib/planificar';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { Rutina } from '../lib/types';
import { peso, pesoEntero } from '../lib/unidades';
import { puntajeGeneral } from '../lib/fuerza';

const INICIAL = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
type Vista = 'rutinas' | 'historial';

function FilaHistorial({ item }: { item: ItemHistorial }) {
  const { datos } = useDatos();
  const abrir = () =>
    item.clase === 'gym' ? router.push({ pathname: '/sesion', params: { id: item.sesion.id } }) : router.push({ pathname: '/entreno-reloj', params: { id: item.reloj.id } });
  const titulo = item.clase === 'gym' ? item.sesion.nombre : item.reloj.tipo;
  const kcal = kcalItem(item);
  const detalle = [
    fechaLarga(item.fecha),
    `${minutosItem(item)} min`,
    kcal ? `${miles(kcal)} kcal` : null,
    item.clase === 'gym' && volumenSesion(item.sesion) > 0 ? pesoEntero(volumenSesion(item.sesion)) : null,
    item.reloj?.fcPromedio ? `${item.reloj.fcPromedio} lpm` : null,
  ].filter(Boolean);
  const ejercicios = item.clase === 'gym' ? item.sesion.ejercicios.map(e => buscarEjercicio(e.ejercicioId, datos.misEjercicios).nombre).join(', ') : item.reloj.fuente;
  return (
    <Pressable onPress={abrir}>
      <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colores.tarjetaAlta, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={item.clase === 'gym' ? 'barbell-outline' : 'watch-outline'} size={18} color={item.clase === 'gym' ? colores.carbos : colores.activas} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.texto, { fontWeight: '600' }]}>{titulo}{item.clase === 'gym' && item.reloj ? '  ⌚' : ''}</Text>
          <Text style={s.suave}>{detalle.join(' · ')}</Text>
          {ejercicios ? <Text style={s.suave} numberOfLines={1}>{ejercicios}</Text> : null}
        </View>
        <Ionicons name="chevron-forward" size={16} color={colores.textoSuave} />
      </Tarjeta>
    </Pressable>
  );
}

export default function EjercicioInicio() {
  const { datos, empezarSesion, guardarRutina } = useDatos();
  const [vista, setVista] = useState<Vista>('rutinas');
  const semana = semanaEjercicio(datos, hoy());
  const historial = useMemo(() => historialCompleto(datos), [datos]);

  const empezar = (r: Rutina | null) => {
    if (datos.sesionActiva) return router.push('/entrenar');
    if (r && r.ejercicios.length) return router.push({ pathname: '/preparar', params: { id: r.id } });
    empezarSesion(r, planificador(datos, r));
    router.push('/entrenar');
  };

  const nuevaRutina = () => {
    const r: Rutina = { id: nuevoId(), nombre: `Rutina ${datos.rutinas.length + 1}`, ejercicios: [] };
    guardarRutina(r);
    router.push({ pathname: '/rutina', params: { id: r.id } });
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      {datos.sesionActiva ? (
        <Pressable onPress={() => router.push('/entrenar')}>
          <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colores.carbos }}>
            <Ionicons name="play-circle" size={22} color={colores.carbos} />
            <Text style={[s.texto, { flex: 1 }]}>En curso: {datos.sesionActiva.nombre}</Text>
            <Text style={{ color: colores.carbos, fontWeight: '600' }}>Continuar</Text>
          </Tarjeta>
        </Pressable>
      ) : null}

      <Tarjeta estilo={{ gap: 10 }}>
        <Text style={s.suave}>Últimos 7 días · gym y Apple Watch</Text>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          {[
            [String(semana.entrenos), 'entrenos'],
            [String(semana.minutos), 'minutos'],
            [miles(semana.kcal), 'kcal activas'],
            [pesoEntero(semana.volumen).split(' (')[0], 'levantados'],
          ].map(([v, n]) => (
            <View key={n}>
              <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>{v}</Text>
              <Text style={s.suave}>{n}</Text>
            </View>
          ))}
        </View>
        <Barras valores={semana.minutosPorDia} etiquetas={semana.fechas.map(f => INICIAL[desdeFecha(f).getDay()])} color={colores.carbos} alto={90} ancho={300} />
      </Tarjeta>

      {(() => {
        const pg = puntajeGeneral(datos);
        return pg ? (
          <Pressable onPress={() => router.push({ pathname: '/ejercicio-detalle', params: { id: pg.ejercicios[0].id } })}>
            <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={[s.texto, { fontSize: 26, fontWeight: '800', color: colores.carbos }]}>{pg.puntaje}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[s.texto, { fontWeight: '600' }]}>Puntaje de fuerza · {pg.nivel}</Text>
                <Text style={s.suave}>Sentadilla, banca, peso muerto y press militar, según tu peso, sexo y edad.</Text>
              </View>
            </Tarjeta>
          </Pressable>
        ) : null;
      })()}

      {!datos.sesionActiva ? <Boton texto="Empezar entrenamiento libre" alPresionar={() => empezar(null)} /> : null}
      <Boton texto="Calculadora de discos y equipo del gym" secundario alPresionar={() => router.push('/discos')} />

      <View style={[s.fila, { marginTop: 4 }]}>
        <Pastilla texto="Rutinas" activa={vista === 'rutinas'} alPresionar={() => setVista('rutinas')} />
        <Pastilla texto="Historial" activa={vista === 'historial'} alPresionar={() => setVista('historial')} />
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => router.push('/ejercicios')} hitSlop={8}>
          <Text style={s.accion}>Ejercicios y récords</Text>
        </Pressable>
      </View>

      {vista === 'rutinas' ? (
        <>
          <TituloSeccion texto="Mis rutinas" accion="Nueva" alPresionar={nuevaRutina} />
          {datos.rutinas.length === 0 ? (
            <Text style={s.suave}>Creá una rutina (por ejemplo, “Pecho y tríceps”) con sus ejercicios, series y repeticiones. Después la empezás con un toque y la app te recuerda lo que levantaste la vez anterior.</Text>
          ) : null}
          {datos.rutinas.map(r => (
            <Tarjeta key={r.id} estilo={{ gap: 8 }}>
              <Pressable onPress={() => router.push({ pathname: '/rutina', params: { id: r.id } })}>
                <View style={[s.fila, { justifyContent: 'space-between' }]}>
                  <Text style={[s.texto, { fontWeight: '700', fontSize: 16 }]}>{r.nombre}</Text>
                  <Text style={s.accion}>Editar</Text>
                </View>
                <Text style={s.suave} numberOfLines={2}>
                  {r.ejercicios.length
                    ? r.ejercicios.map(x => `${buscarEjercicio(x.ejercicioId, datos.misEjercicios).nombre} ${x.series}×${x.repsMin === x.repsMax ? x.repsMax : `${x.repsMin}-${x.repsMax}`}`).join(' · ')
                    : 'Sin ejercicios todavía'}
                </Text>
              </Pressable>
              <Boton texto={datos.sesionActiva?.rutinaId === r.id ? 'Continuar' : 'Empezar'} secundario alPresionar={() => empezar(r)} deshabilitado={!r.ejercicios.length || (!!datos.sesionActiva && datos.sesionActiva.rutinaId !== r.id)} />
            </Tarjeta>
          ))}
        </>
      ) : (
        <>
          <TituloSeccion texto="Historial" />
          {historial.length === 0 ? (
            <Text style={s.suave}>
              Aquí aparecen tus sesiones de gym y los entrenamientos del Apple Watch (app Fitness). Para copiar los del reloj, activá Apple Salud en Más › Apple Salud.
            </Text>
          ) : null}
          {historial.slice(0, 60).map(x => (
            <FilaHistorial key={(x.clase === 'gym' ? x.sesion.id : x.reloj.id) + x.inicio} item={x} />
          ))}
        </>
      )}
    </ScrollView>
  );
}

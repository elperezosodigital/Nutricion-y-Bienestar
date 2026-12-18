import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, Vibration, View } from 'react-native';

import { Boton, s, Tarjeta } from '../components/ui';
import { buscarEjercicio, cerrarSesion, recordsDeSesion, textoSerie, ultimaVez } from '../lib/ejercicios';
import { avisarFinDescanso } from '../lib/notificaciones';
import { descansoEnBloqueo } from '../lib/fueraDeApp';
import { salud } from '../lib/salud';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { EjercicioSesion, SerieHecha, Sesion, TipoSerie } from '../lib/types';

const TIPOS: { t: TipoSerie; letra: string; color: string; nombre: string }[] = [
  { t: 'normal', letra: '', color: colores.texto, nombre: 'Normal' },
  { t: 'calentamiento', letra: 'C', color: colores.grasa, nombre: 'Calentamiento (no cuenta para récords)' },
  { t: 'fallo', letra: 'F', color: colores.proteina, nombre: 'Al fallo' },
  { t: 'descendente', letra: 'D', color: colores.calorias, nombre: 'Descendente (drop set)' },
];
import { desdeUnidad, enUnidad, peso1, unidadPrincipal, unidadSecundaria } from '../lib/unidades';

const numero = (t: string) => {
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

const reloj = (seg: number) => {
  const h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), x = seg % 60;
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(x).padStart(2, '0')}`;
};

function useAhora() {
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return ahora;
}

function CampoNumero({ valor, alCambiar, ancho }: { valor: number; alCambiar: (n: number) => void; ancho: number }) {
  const [texto, setTexto] = useState(valor ? String(valor).replace('.', ',') : '');
  return (
    <TextInput
      value={texto}
      onChangeText={t => {
        setTexto(t);
        alCambiar(numero(t));
      }}
      keyboardType="decimal-pad"
      placeholder="0"
      placeholderTextColor={colores.textoSuave}
      selectTextOnFocus
      style={{ width: ancho, backgroundColor: colores.tarjetaAlta, color: colores.texto, borderRadius: 8, paddingVertical: 8, textAlign: 'center', fontSize: 16 }}
    />
  );
}

/** Peso en la unidad principal; se guarda en kg y abajo se ve en la otra unidad. */
function CampoPeso({ kg, alCambiar }: { kg: number; alCambiar: (kg: number) => void }) {
  return (
    <View style={{ width: 70, alignItems: 'center' }}>
      <CampoNumero valor={Math.round(enUnidad(kg) * 10) / 10} alCambiar={n => alCambiar(desdeUnidad(n))} ancho={70} />
      {kg > 0 ? <Text style={[s.suave, { fontSize: 11 }]}>{peso1(kg, unidadSecundaria())}</Text> : null}
    </View>
  );
}

function TarjetaEjercicio({ ej, indice, previo }: { ej: EjercicioSesion; indice: number; previo: EjercicioSesion | null }) {
  const { datos, cambiarSesionActiva, actualizar } = useDatos();
  const info = buscarEjercicio(ej.ejercicioId, datos.misEjercicios);
  const gymId = datos.ajustes.gymActual;
  const notaFija = datos.notasEjercicio[ej.ejercicioId]?.[gymId] ?? '';
  const guardarNotaFija = (nota: string) =>
    actualizar(d => ({ ...d, notasEjercicio: { ...d.notasEjercicio, [ej.ejercicioId]: { ...d.notasEjercicio[ej.ejercicioId], [gymId]: nota } } }));
  const siguienteTipo = (i: number) => {
    const actual = TIPOS.findIndex(x => x.t === (ej.series[i].tipo ?? 'normal'));
    cambiarSerie(i, { tipo: TIPOS[(actual + 1) % TIPOS.length].t });
  };
  const cambiarEj = (f: (e: EjercicioSesion) => EjercicioSesion) =>
    cambiarSesionActiva(ses => ({ ...ses, ejercicios: ses.ejercicios.map((x, i) => (i === indice ? f(x) : x)) }));
  const cambiarSerie = (i: number, cambio: Partial<SerieHecha>) => cambiarEj(e => ({ ...e, series: e.series.map((x, j) => (j === i ? { ...x, ...cambio } : x)) }));
  const previas = previo?.series ?? [];

  const marcar = (i: number) => {
    const serie = ej.series[i];
    const hecha = !serie.hecha;
    cambiarSesionActiva(ses => {
      // En una superserie el descanso empieza después del último ejercicio del grupo.
      const sig = ses.ejercicios[indice + 1];
      const sigueGrupo = !!ej.superserie && sig?.superserie === ej.superserie;
      return {
        ...ses,
        ejercicios: ses.ejercicios.map((x, k) => (k === indice ? { ...x, series: x.series.map((y, j) => (j === i ? { ...y, hecha } : y)) } : x)),
        finDescanso: hecha && ej.descansoSeg > 0 && !sigueGrupo ? Date.now() + ej.descansoSeg * 1000 : ses.finDescanso,
      };
    });
  };

  const opciones = () =>
    Alert.alert(info.nombre, undefined, [
      { text: 'Ver historial y récords', onPress: () => router.push({ pathname: '/ejercicio-detalle', params: { id: ej.ejercicioId } }) },
      { text: 'Subir', onPress: () => cambiarSesionActiva(ses => mover(ses, indice, -1)) },
      { text: 'Bajar', onPress: () => cambiarSesionActiva(ses => mover(ses, indice, 1)) },
      { text: 'Quitar ejercicio', style: 'destructive', onPress: () => cambiarSesionActiva(ses => ({ ...ses, ejercicios: ses.ejercicios.filter((_, k) => k !== indice) })) },
      { text: 'Cancelar', style: 'cancel' },
    ]);

  return (
    <Tarjeta estilo={{ gap: 8 }}>
      <View style={[s.fila, { justifyContent: 'space-between' }]}>
        <Text style={[s.texto, { fontWeight: '700', fontSize: 16, flex: 1, color: colores.proteina }]}>{info.nombre}</Text>
        {ej.superserie ? (
          <View style={{ backgroundColor: colores.calorias, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginRight: 8 }}>
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Superserie {ej.superserie}</Text>
          </View>
        ) : null}
        {info.equipo === 'barra' ? (
          <Pressable
            onPress={() => router.push({ pathname: '/discos', params: { kg: String(ej.series.find(x => !x.hecha)?.kg ?? ej.series[0]?.kg ?? 0) } })}
            hitSlop={8}
            style={{ marginRight: 12 }}
            accessibilityLabel="Calculadora de discos"
          >
            <Ionicons name="disc-outline" size={20} color={colores.textoSuave} />
          </Pressable>
        ) : null}
        <Pressable onPress={opciones} hitSlop={10}>
          <Ionicons name="ellipsis-horizontal" size={20} color={colores.textoSuave} />
        </Pressable>
      </View>
      <View style={[s.fila, { paddingHorizontal: 2 }]}>
        <Text style={[s.suave, { width: 34 }]}>Serie</Text>
        <Text style={[s.suave, { flex: 1 }]}>Anterior</Text>
        <Text style={[s.suave, { width: 70, textAlign: 'center' }]}>{unidadPrincipal()}</Text>
        <Text style={[s.suave, { width: 56, textAlign: 'center' }]}>Reps</Text>
        <View style={{ width: 40 }} />
      </View>
      {ej.series.map((serie, i) => (
        <Pressable
          key={`${i}-${ej.series.length}`}
          onLongPress={() => cambiarEj(e => ({ ...e, series: e.series.filter((_, j) => j !== i) }))}
          style={[s.fila, { paddingVertical: 2, borderRadius: 8, backgroundColor: serie.hecha ? 'rgba(93,187,122,0.15)' : 'transparent' }]}
        >
          <Pressable onPress={() => siguienteTipo(i)} hitSlop={4} style={{ width: 34, alignItems: 'center' }} accessibilityLabel="Cambiar tipo de serie">
            {(() => {
              const tipo = TIPOS.find(x => x.t === (serie.tipo ?? 'normal'))!;
              return <Text style={[s.texto, { fontWeight: '700', color: tipo.color }]}>{tipo.letra || i + 1 - ej.series.slice(0, i).filter(x => x.tipo === 'calentamiento').length}</Text>;
            })()}
          </Pressable>
          <Text style={[s.suave, { flex: 1 }]}>{previas[i] ? textoSerie(previas[i]) : '—'}</Text>
          <CampoPeso kg={serie.kg} alCambiar={kg => cambiarSerie(i, { kg })} />
          <CampoNumero valor={serie.reps} alCambiar={reps => cambiarSerie(i, { reps: Math.round(reps) })} ancho={56} />
          <Pressable onPress={() => marcar(i)} hitSlop={6} style={{ width: 40, alignItems: 'center' }}>
            <Ionicons name={serie.hecha ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={serie.hecha ? colores.carbos : colores.textoSuave} />
          </Pressable>
        </Pressable>
      ))}
      <Pressable
        onPress={() =>
          cambiarEj(e => {
            const ultima = e.series[e.series.length - 1];
            return { ...e, series: [...e.series, { kg: ultima?.kg ?? 0, reps: ultima?.reps ?? 10, hecha: false }] };
          })
        }
        style={{ paddingVertical: 8, alignItems: 'center', backgroundColor: colores.tarjetaAlta, borderRadius: 8 }}
      >
        <Text style={s.texto}>+ Agregar serie</Text>
      </Pressable>
      {ej.sugerencia ? <Text style={{ color: colores.carbos, fontSize: 13 }}>{ej.sugerencia}</Text> : null}
      <TextInput
        defaultValue={notaFija}
        onEndEditing={e => guardarNotaFija(e.nativeEvent.text.trim())}
        placeholder={`Nota fija para ${datos.ajustes.gyms.find(g => g.id === gymId)?.nombre ?? 'este gym'} (ej.: asiento en 4)`}
        placeholderTextColor={colores.textoSuave}
        style={{ backgroundColor: colores.tarjetaAlta, color: colores.grasa, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13 }}
      />
      <Text style={s.suave}>Descanso {Math.round(ej.descansoSeg / 60 * 10) / 10} min · tocá el número de la serie para marcarla como calentamiento (C), al fallo (F) o descendente (D) · mantenela presionada para borrarla.</Text>
    </Tarjeta>
  );
}

function mover(ses: Sesion, i: number, paso: number): Sesion {
  const j = i + paso;
  if (j < 0 || j >= ses.ejercicios.length) return ses;
  const lista = [...ses.ejercicios];
  [lista[i], lista[j]] = [lista[j], lista[i]];
  return { ...ses, ejercicios: lista };
}

export default function Entrenar() {
  const { datos, cambiarSesionActiva, terminarSesion, descartarSesion } = useDatos();
  const ses = datos.sesionActiva;
  const ahora = useAhora();
  const vibro = useRef<number | null>(null);
  const restante = ses?.finDescanso ? Math.ceil((ses.finDescanso - ahora) / 1000) : 0;

  useEffect(() => {
    if (ses?.finDescanso && restante <= 0 && vibro.current !== ses.finDescanso) {
      vibro.current = ses.finDescanso;
      Vibration.vibrate([0, 400, 200, 400]);
      cambiarSesionActiva(x => ({ ...x, finDescanso: null }));
    }
  }, [restante, ses?.finDescanso, cambiarSesionActiva]);

  // Aviso con la app cerrada o el teléfono bloqueado.
  const siguiente = ses?.ejercicios.find(e => e.series.some(x => !x.hecha));
  const nombreSiguiente = siguiente ? buscarEjercicio(siguiente.ejercicioId, datos.misEjercicios).nombre : 'tu próxima serie';
  useEffect(() => {
    avisarFinDescanso(ses?.finDescanso ?? null, nombreSiguiente, datos.ajustes.avisos.descanso).catch(() => {});
    const pendiente = siguiente?.series.findIndex(x => !x.hecha) ?? -1;
    descansoEnBloqueo(ses?.finDescanso ?? null, nombreSiguiente, pendiente >= 0 ? `Sigue la serie ${pendiente + 1} de ${siguiente!.series.length}` : 'Última serie lista').catch(() => {});
  }, [ses?.finDescanso, nombreSiguiente, datos.ajustes.avisos.descanso]); // eslint-disable-line react-hooks/exhaustive-deps

  // Al salir del entreno se quita el descanso de la pantalla de bloqueo.
  useEffect(() => () => void descansoEnBloqueo(null, '', ''), []);

  if (!ses) {
    return (
      <View style={[s.pantalla, { padding: 24, gap: 12 }]}>
        <Text style={s.texto}>No hay un entrenamiento en curso.</Text>
        <Boton texto="Ir a Ejercicio" alPresionar={() => router.replace('/ejercicio')} />
      </View>
    );
  }

  const transcurrido = Math.max(0, Math.floor((ahora - new Date(ses.inicio).getTime()) / 1000));
  const hechas = ses.ejercicios.reduce((t, e) => t + e.series.filter(x => x.hecha).length, 0);

  const terminar = () => {
    if (!hechas) {
      Alert.alert('Sin series marcadas', 'Marcá con ✓ las series que hiciste, o descartá el entrenamiento.');
      return;
    }
    const pendientes = ses.ejercicios.reduce((t, e) => t + e.series.filter(x => !x.hecha).length, 0);
    const confirmar = () => {
      const cerrada = cerrarSesion(ses);
      const records = recordsDeSesion(cerrada, datos.sesiones, datos.misEjercicios);
      terminarSesion(cerrada);
      if (datos.ajustes.saludActiva && datos.ajustes.guardarEntrenosEnSalud && salud.disponible()) {
        salud.guardarEntrenoGym(new Date(cerrada.inicio), new Date(cerrada.fin as string), cerrada.id).catch(() => undefined);
      }
      router.replace({ pathname: '/sesion', params: { id: cerrada.id, records: records.join('|') } });
    };
    if (pendientes) {
      Alert.alert('Terminar entrenamiento', pendientes === 1 ? 'Hay 1 serie sin marcar; no se va a guardar.' : `Hay ${pendientes} series sin marcar; no se van a guardar.`, [
        { text: 'Seguir entrenando', style: 'cancel' },
        { text: 'Terminar', onPress: confirmar },
      ]);
    } else confirmar();
  };

  const descartar = () =>
    Alert.alert('Descartar entrenamiento', 'Se borra todo lo anotado en esta sesión.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          descartarSesion();
          router.back();
        },
      },
    ]);

  return (
    <View style={s.pantalla}>
      <ScrollView contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
        <Tarjeta estilo={{ gap: 6 }}>
          <TextInput
            value={ses.nombre}
            onChangeText={nombre => cambiarSesionActiva(x => ({ ...x, nombre }))}
            style={{ color: colores.texto, fontSize: 20, fontWeight: '700' }}
          />
          <View style={[s.fila, { justifyContent: 'space-between' }]}>
            <Text style={s.suave}>Tiempo {reloj(transcurrido)}</Text>
            <Text style={s.suave}>{hechas} {hechas === 1 ? 'serie hecha' : 'series hechas'}</Text>
          </View>
        </Tarjeta>

        {ses.ejercicios.map((ej, i) => (
          <TarjetaEjercicio key={`${ej.ejercicioId}-${i}`} ej={ej} indice={i} previo={ultimaVez(ej.ejercicioId, datos.sesiones, ses.id)} />
        ))}

        <Boton texto="+ Agregar ejercicio" secundario alPresionar={() => router.push({ pathname: '/ejercicios', params: { para: 'sesion' } })} />
        <Boton texto="Terminar entrenamiento" alPresionar={terminar} />
        <Pressable onPress={descartar} style={{ alignItems: 'center', padding: 12 }}>
          <Text style={{ color: colores.proteina }}>Descartar entrenamiento</Text>
        </Pressable>
      </ScrollView>

      {restante > 0 ? (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 28, backgroundColor: colores.tarjetaAlta, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colores.carbos }}>
          <Ionicons name="timer-outline" size={22} color={colores.carbos} />
          <Text style={{ color: colores.texto, fontSize: 22, fontWeight: '700', flex: 1 }}>Descanso {reloj(restante)}</Text>
          {[
            ['−15', -15],
            ['+15', 15],
          ].map(([t, d]) => (
            <Pressable key={t} onPress={() => cambiarSesionActiva(x => ({ ...x, finDescanso: (x.finDescanso ?? Date.now()) + (d as number) * 1000 }))} style={{ padding: 6 }}>
              <Text style={{ color: colores.texto, fontWeight: '600' }}>{t}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => cambiarSesionActiva(x => ({ ...x, finDescanso: null }))} style={{ padding: 6 }}>
            <Text style={{ color: colores.carbos, fontWeight: '600' }}>Saltar</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

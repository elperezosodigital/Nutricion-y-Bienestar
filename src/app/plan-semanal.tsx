import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Boton, Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { ALIMENTOS_BASE, macrosDe, normalizar } from '../lib/alimentos';
import { desdeFecha, fechaLarga, hoy, sumarDias } from '../lib/fechas';
import { guardarPlan, leerPlan, miPerfil, nubeDisponible } from '../lib/nube';
import { desdeLaPareja, listaCompras, macrosPlanDia, MOMENTOS, planVacio } from '../lib/planSemanal';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { Alimento, MomentoComida, PlanSemanal } from '../lib/types';

const lunesDe = (f: string) => sumarDias(f, -((desdeFecha(f).getDay() + 6) % 7));
const PROPORCIONES = [60, 70, 80, 90, 100, 110, 120];

export default function PlanDeSemana() {
  const { datos, actualizar, agregarEntrada } = useDatos();
  const [semana, setSemana] = useState(lunesDe(hoy()));
  const [celda, setCelda] = useState<{ fecha: string; momento: MomentoComida } | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [nube, setNube] = useState<{ yo: string; pareja: string | null } | null>(null);
  const todos = useMemo(() => [...datos.misAlimentos.filter(a => a.ingredientes), ...datos.misAlimentos.filter(a => !a.ingredientes), ...ALIMENTOS_BASE], [datos.misAlimentos]);
  const plan: PlanSemanal = datos.plan?.semana === semana ? datos.plan : planVacio(semana);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(semana, i));
  const compras = listaCompras(plan, todos);

  const guardar = (p: PlanSemanal) => actualizar(d => ({ ...d, plan: p }));

  // Si hay pareja, trae el plan compartido de la semana cuando el propio está vacío.
  useEffect(() => {
    if (!nubeDisponible() || !datos.ajustes.parejaUnida) return;
    miPerfil()
      .then(async yo => {
        if (!yo) return;
        setNube({ yo: yo.id, pareja: yo.pareja_id });
        const remoto = await leerPlan(yo.id, yo.pareja_id, semana);
        if (remoto && !Object.keys(plan.comidas).length) guardar(desdeLaPareja(remoto, yo.id));
      })
      .catch(() => undefined);
  }, [semana, datos.ajustes.parejaUnida]); // eslint-disable-line react-hooks/exhaustive-deps

  const elegir = (a: Alimento) => {
    if (!celda) return;
    const g = a.porcion.gramos;
    guardar({
      ...plan,
      comidas: {
        ...plan.comidas,
        [`${celda.fecha}|${celda.momento}`]: { alimentoId: a.id, nombre: a.nombre, gramosMios: g, gramosPareja: Math.round((g * plan.proporcionPareja) / 100) },
      },
    });
    setCelda(null);
    setBusqueda('');
  };

  const quitar = (k: string) => {
    const comidas = { ...plan.comidas };
    delete comidas[k];
    guardar({ ...plan, comidas });
  };

  const registrar = (fecha: string, momento: MomentoComida) => {
    const c = plan.comidas[`${fecha}|${momento}`];
    const a = c && todos.find(x => x.id === c.alimentoId);
    if (!a) return;
    agregarEntrada({ fecha, hora: MOMENTOS.find(m => m.clave === momento)!.hora, nombre: a.nombre, gramos: c.gramosMios, ...macrosDe(a, c.gramosMios) });
    Alert.alert('Registrado', `${a.nombre} quedó en tu registro.`);
  };

  const compartir = async () => {
    try {
      if (!nube?.pareja) throw new Error('Uní tu cuenta con tu pareja en Más › Cuenta y pareja.');
      await guardarPlan(nube.yo, nube.pareja, { ...plan, autor: nube.yo });
      Alert.alert('Listo', 'Tu pareja ve este plan (con su porción) al abrir Plan de la semana.');
    } catch (e) {
      Alert.alert('No se pudo compartir', e instanceof Error ? e.message : 'Sin conexión.');
    }
  };

  const resultados = busqueda.trim() ? todos.filter(a => normalizar(a.nombre).includes(normalizar(busqueda))) : todos.slice(0, 60);

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40, gap: 12 }]}>
      <View style={[s.fila, { justifyContent: 'space-between' }]}>
        <Pressable onPress={() => setSemana(sumarDias(semana, -7))} hitSlop={8}><Ionicons name="chevron-back" size={22} color={colores.texto} /></Pressable>
        <Text style={[s.texto, { fontWeight: '600' }]}>Semana del {fechaLarga(semana).toLowerCase()}</Text>
        <Pressable onPress={() => setSemana(sumarDias(semana, 7))} hitSlop={8}><Ionicons name="chevron-forward" size={22} color={colores.texto} /></Pressable>
      </View>

      <Text style={s.suave}>Tu pareja come el {plan.proporcionPareja} % de tu porción:</Text>
      <View style={[s.fila, { flexWrap: 'wrap' }]}>
        {PROPORCIONES.map(p => (
          <Pastilla
            key={p}
            texto={`${p} %`}
            activa={plan.proporcionPareja === p}
            alPresionar={() => {
              const comidas = Object.fromEntries(Object.entries(plan.comidas).map(([k, c]) => [k, { ...c, gramosPareja: Math.round((c.gramosMios * p) / 100) }]));
              guardar({ ...plan, proporcionPareja: p, comidas });
            }}
          />
        ))}
      </View>

      {dias.map(f => {
        const m = macrosPlanDia(plan, f, todos);
        return (
          <Tarjeta key={f} estilo={{ gap: 6 }}>
            <View style={[s.fila, { justifyContent: 'space-between' }]}>
              <Text style={[s.texto, { fontWeight: '600' }]}>{fechaLarga(f)}</Text>
              {m.kcal ? <Text style={s.suave}>{m.kcal} kcal · {m.proteina} P (tu porción)</Text> : null}
            </View>
            {MOMENTOS.map(mo => {
              const k = `${f}|${mo.clave}`;
              const c = plan.comidas[k];
              return (
                <View key={k} style={[s.fila, { gap: 8, paddingVertical: 4 }]}>
                  <Text style={[s.suave, { width: 74 }]}>{mo.nombre}</Text>
                  <Pressable style={{ flex: 1 }} onPress={() => setCelda({ fecha: f, momento: mo.clave })} onLongPress={() => c && quitar(k)}>
                    {c ? (
                      <Text style={s.texto} numberOfLines={1}>
                        {c.nombre} <Text style={s.suave}>· {c.gramosMios} g / {c.gramosPareja} g</Text>
                      </Text>
                    ) : (
                      <Text style={[s.suave, { color: colores.acento }]}>+ Elegir</Text>
                    )}
                  </Pressable>
                  {c && f <= hoy() ? (
                    <Pressable onPress={() => registrar(f, mo.clave)} hitSlop={6} accessibilityLabel="Registrar esta comida">
                      <Ionicons name="checkmark-circle-outline" size={22} color={colores.carbos} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </Tarjeta>
        );
      })}
      <Text style={s.suave}>Tocá una comida para cambiarla; mantenela presionada para quitarla. Con ✓ la registrás con tu porción.</Text>

      <TituloSeccion texto="Lista de compras" />
      <Tarjeta estilo={{ gap: 4 }}>
        {compras.length ? (
          compras.map(x => {
            const hecho = plan.comprado.includes(x.nombre);
            return (
              <Pressable
                key={x.nombre}
                onPress={() => guardar({ ...plan, comprado: hecho ? plan.comprado.filter(y => y !== x.nombre) : [...plan.comprado, x.nombre] })}
                style={[s.fila, { gap: 10, paddingVertical: 6 }]}
              >
                <Ionicons name={hecho ? 'checkbox' : 'square-outline'} size={20} color={hecho ? colores.carbos : colores.textoSuave} />
                <Text style={[s.texto, { flex: 1, textDecorationLine: hecho ? 'line-through' : 'none', opacity: hecho ? 0.6 : 1 }]}>{x.nombre}</Text>
                <Text style={s.suave}>{x.gramos >= 1000 ? `${(x.gramos / 1000).toFixed(1).replace('.', ',')} kg` : `${x.gramos} g`}</Text>
              </Pressable>
            );
          })
        ) : (
          <Text style={s.suave}>Elegí comidas para la semana y aquí aparecen los ingredientes para los dos.</Text>
        )}
      </Tarjeta>
      {datos.ajustes.parejaUnida ? <Boton texto="Compartir el plan con mi pareja" secundario alPresionar={compartir} /> : null}

      <Modal visible={!!celda} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setCelda(null)}>
        <View style={[s.pantalla, { paddingTop: 16 }]}>
          <View style={[s.fila, { paddingHorizontal: 16, justifyContent: 'space-between' }]}>
            <Text style={[s.texto, { fontWeight: '700', fontSize: 17 }]}>{celda ? `${fechaLarga(celda.fecha)} · ${MOMENTOS.find(m => m.clave === celda.momento)?.nombre}` : ''}</Text>
            <Pressable onPress={() => setCelda(null)} hitSlop={8}><Ionicons name="close" size={22} color={colores.texto} /></Pressable>
          </View>
          <TextInput
            placeholder="Buscar receta o alimento"
            placeholderTextColor={colores.textoSuave}
            value={busqueda}
            onChangeText={setBusqueda}
            style={{ margin: 16, backgroundColor: colores.tarjetaAlta, color: colores.texto, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, fontSize: 16 }}
          />
          <FlatList
            data={resultados}
            keyExtractor={a => a.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable onPress={() => elegir(item)} style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
                <Text style={s.texto}>{item.ingredientes ? '🍲 ' : ''}{item.nombre}</Text>
                <Text style={s.suave}>1 {item.porcion.nombre} · {item.porcion.gramos} g · {macrosDe(item, item.porcion.gramos).kcal} kcal</Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </ScrollView>
  );
}

import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Boton, Campo, Opcion, s, Tarjeta } from '../components/ui';
import { gastoInicial, metaDiaria } from '../lib/calculos';
import { calcularResumen } from '../lib/resumen';
import { useDatos } from '../lib/store';
import type { Dieta, NivelProteina, Objetivo, Perfil } from '../lib/types';
import { desdeUnidad, enUnidad, peso, unidadPrincipal } from '../lib/unidades';

const PASOS = ['Meta', 'Dieta', 'Proteína', 'Listo'] as const;

export default function Programa() {
  const { datos, guardarPerfil } = useDatos();
  const [p, setP] = useState<Perfil>(datos.perfil);
  const [paso, setPaso] = useState(0);
  const u = unidadPrincipal();
  const [pesoMeta, setPesoMeta] = useState(p.pesoMetaKg ? String(Math.round(enUnidad(p.pesoMetaKg) * 10) / 10).replace('.', ',') : '');
  const r = calcularResumen(datos);
  const kg = r.pesoTendenciaKg ?? r.pesoActual ?? 70;
  const gasto = r.gastoPorDatos ? r.gasto : Math.round(gastoInicial(p, kg));
  const meta = metaDiaria(p, kg, gasto);

  const fijar = <K extends keyof Perfil>(k: K, v: Perfil[K]) => setP(x => ({ ...x, [k]: v }));

  const terminar = () => {
    const n = Math.round(desdeUnidad(Number(pesoMeta.replace(',', '.'))) * 100) / 100;
    guardarPerfil({ ...p, pesoMetaKg: Number.isFinite(n) && n > 0 ? n : null });
    router.back();
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
      <Text style={s.suave}>Paso {paso + 1} de {PASOS.length}</Text>

      {paso === 0 ? (
        <View style={{ gap: 10 }}>
          <Text style={s.tituloSeccion}>¿Cuál es tu meta?</Text>
          {([
            ['bajar', 'Bajar de peso', 'Déficit de calorías según el ritmo'],
            ['mantener', 'Mantener', 'Comer lo mismo que gastás'],
            ['subir', 'Subir de peso', 'Superávit de calorías según el ritmo'],
          ] as [Objetivo, string, string][]).map(([v, t, d]) => (
            <Opcion key={v} titulo={t} detalle={d} activa={p.objetivo === v} alPresionar={() => fijar('objetivo', v)} />
          ))}
          {p.objetivo !== 'mantener' ? (
            <>
              <Campo etiqueta="Peso meta" unidad={u} keyboardType="decimal-pad" value={pesoMeta} onChangeText={setPesoMeta} />
              <Text style={s.tituloSeccion}>Ritmo semanal</Text>
              {[
                [0.25, 'Suave'],
                [0.5, 'Estándar'],
                [0.75, 'Rápido'],
                [1, 'Muy rápido'],
              ].map(([v, t]) => (
                <Opcion key={v} titulo={`${t}: ${v} % del peso`} detalle={`${peso((Number(v) / 100) * kg, { dec: 2 })} por semana`} activa={p.ritmoPct === v} alPresionar={() => fijar('ritmoPct', Number(v))} />
              ))}
            </>
          ) : null}
        </View>
      ) : null}

      {paso === 1 ? (
        <View style={{ gap: 10 }}>
          <Text style={s.tituloSeccion}>¿Qué dieta preferís?</Text>
          {([
            ['balanceada', 'Balanceada', 'Reparto normal de carbohidratos y grasa'],
            ['bajaGrasa', 'Baja en grasa', 'Menos grasa, más carbohidratos y proteína'],
            ['bajaCarbos', 'Baja en carbohidratos', 'Menos carbohidratos, más grasa y proteína'],
            ['keto', 'Keto', 'Carbohidratos muy bajos, grasa alta'],
          ] as [Dieta, string, string][]).map(([v, t, d]) => (
            <Opcion key={v} titulo={t} detalle={d} activa={p.dieta === v} alPresionar={() => fijar('dieta', v)} />
          ))}
        </View>
      ) : null}

      {paso === 2 ? (
        <View style={{ gap: 10 }}>
          <Text style={s.tituloSeccion}>¿Cuánta proteína?</Text>
          {([
            ['baja', 'Baja', '1,2 g por kilo'],
            ['moderada', 'Moderada', '1,6 g por kilo'],
            ['alta', 'Alta', '2,0 g por kilo'],
            ['extraAlta', 'Extra alta', '2,4 g por kilo'],
          ] as [NivelProteina, string, string][]).map(([v, t, d]) => (
            <Opcion key={v} titulo={t} detalle={d} activa={p.proteina === v} alPresionar={() => fijar('proteina', v)} />
          ))}
        </View>
      ) : null}

      {paso === 3 ? (
        <Tarjeta estilo={{ gap: 10 }}>
          <Text style={s.tituloSeccion}>Tu programa está listo</Text>
          <Text style={s.texto}>Gasto estimado: {gasto} kcal</Text>
          <Text style={s.texto}>Meta diaria: {meta.kcal} kcal</Text>
          <Text style={s.texto}>Proteína {meta.proteina} g · Grasa {meta.grasa} g · Carbos {meta.carbos} g</Text>
          <Text style={s.suave}>
            {r.gastoPorDatos ? 'El gasto sale de tus comidas y pesajes recientes.' : 'El gasto es una estimación inicial con tu perfil; se ajusta cuando haya datos.'}
          </Text>
        </Tarjeta>
      ) : null}

      <View style={{ gap: 8, marginTop: 8 }}>
        {paso < PASOS.length - 1 ? <Boton texto="Siguiente" alPresionar={() => setPaso(paso + 1)} /> : <Boton texto="Guardar programa" alPresionar={terminar} />}
        {paso > 0 ? <Boton texto="Atrás" secundario alPresionar={() => setPaso(paso - 1)} /> : null}
      </View>
    </ScrollView>
  );
}

import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Encabezado, s, Tarjeta, TituloSeccion } from '../../components/ui';
import { ritmoKgSemana } from '../../lib/calculos';
import { calcularResumen } from '../../lib/resumen';
import { useDatos } from '../../lib/store';
import { colores } from '../../lib/theme';

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const OBJETIVO = { bajar: 'Bajar de peso', mantener: 'Mantener el peso', subir: 'Subir de peso' } as const;
const DIETA = { balanceada: 'Balanceada', bajaGrasa: 'Baja en grasa', bajaCarbos: 'Baja en carbohidratos', keto: 'Keto' } as const;

function Celda({ texto, color, alto }: { texto: string; color: string; alto: number }) {
  return (
    <View style={{ height: alto, backgroundColor: color, borderRadius: 4, alignItems: 'center', justifyContent: 'center', marginTop: 3 }}>
      <Text style={{ fontSize: 10, color: '#1A1A1A', fontWeight: '600' }}>{texto}</Text>
    </View>
  );
}

export default function Estrategia() {
  const { datos } = useDatos();
  const arriba = useSafeAreaInsets().top;
  const r = useMemo(() => calcularResumen(datos), [datos]);
  const { perfil } = datos;
  const kg = r.pesoTendenciaKg ?? r.pesoActual;

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingTop: arriba + 8 }]}>
      <Encabezado texto="Estrategia" />

      <Tarjeta estilo={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
        <Text style={{ color: colores.texto, fontSize: 22, fontWeight: '900', letterSpacing: 1 }}>CHECK-IN</Text>
        <Text style={s.suave}>
          {r.gastoPorDatos
            ? `Tu gasto según tus datos es ${r.gasto} kcal; la meta ya está ajustada.`
            : 'Necesito al menos 7 días de comidas y 2 pesajes para ajustar con tus datos.'}
        </Text>
      </Tarjeta>

      <TituloSeccion texto="En curso" />
      <Tarjeta estilo={{ gap: 10 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Programa</Text>
        <View style={[s.fila, { gap: 4 }]}>
          {DIAS.map(d => (
            <View key={d} style={{ flex: 1 }}>
              <View style={{ backgroundColor: colores.calorias, borderRadius: 999, alignItems: 'center', paddingVertical: 2 }}>
                <Text style={{ fontSize: 10, color: '#fff', fontWeight: '700' }}>{r.meta.kcal}</Text>
              </View>
              <Celda texto={`${r.meta.proteina} P`} color={colores.proteina} alto={64} />
              <Celda texto={`${r.meta.grasa} G`} color={colores.grasa} alto={36} />
              <Celda texto={`${r.meta.carbos} C`} color={colores.carbos} alto={44} />
              <Text style={[s.suave, { textAlign: 'center', marginTop: 4 }]}>{d}</Text>
            </View>
          ))}
        </View>
        <Text style={s.suave}>
          {DIETA[perfil.dieta]} · gasto estimado {r.gasto} kcal
        </Text>
        <Boton texto="Editar programa" secundario alPresionar={() => router.push('/programa')} />
      </Tarjeta>

      <Tarjeta estilo={{ gap: 10 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Meta: {OBJETIVO[perfil.objetivo]}</Text>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          <View>
            <Text style={{ color: colores.texto, fontSize: 22 }}>{perfil.pesoMetaKg ?? '—'} <Text style={s.suave}>kg</Text></Text>
            <Text style={s.suave}>Peso meta</Text>
          </View>
          <View>
            <Text style={{ color: colores.texto, fontSize: 22 }}>
              {perfil.objetivo === 'mantener' || !kg ? '—' : `${perfil.objetivo === 'bajar' ? '−' : '+'}${ritmoKgSemana(perfil, kg).toFixed(2)}`} <Text style={s.suave}>kg</Text>
            </Text>
            <Text style={s.suave}>Por semana</Text>
          </View>
          <View>
            <Text style={{ color: colores.texto, fontSize: 22 }}>{perfil.objetivo === 'mantener' ? '—' : `${perfil.ritmoPct}`} <Text style={s.suave}>%</Text></Text>
            <Text style={s.suave}>Del peso</Text>
          </View>
        </View>
        <Boton texto="Editar meta" secundario alPresionar={() => router.push('/programa')} />
      </Tarjeta>

      <Boton texto="Registrar peso" alPresionar={() => router.push('/pesaje')} />
    </ScrollView>
  );
}

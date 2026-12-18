import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Encabezado, s, Tarjeta, TituloSeccion } from '../../components/ui';
import { ritmoKgSemana } from '../../lib/calculos';
import { calcularResumen, checkinPendiente, fechaCheckinActual, NOMBRE_DIA } from '../../lib/resumen';
import { fechaLarga } from '../../lib/fechas';
import { Pastilla } from '../../components/ui';
import { useDatos } from '../../lib/store';
import { colores } from '../../lib/theme';
import { peso, pesoEntero } from '../../lib/unidades';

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
  const { datos, guardarAjustes } = useDatos();
  const pendiente = checkinPendiente(datos);
  const arriba = useSafeAreaInsets().top;
  const r = useMemo(() => calcularResumen(datos), [datos]);
  const { perfil } = datos;
  const kg = r.pesoTendenciaKg ?? r.pesoActual;

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingTop: arriba + 8 }]}>
      <Encabezado texto="Estrategia" />

      <Tarjeta estilo={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
        <Text style={{ color: colores.texto, fontSize: 22, fontWeight: '900', letterSpacing: 1 }}>CHECK-IN</Text>
        <Text style={[s.suave, { textAlign: 'center' }]}>
          {pendiente
            ? `Toca tu check-in de esta semana (${fechaLarga(fechaCheckinActual(datos)).toLowerCase()}).`
            : `Listo por esta semana. El próximo es el ${NOMBRE_DIA[datos.ajustes.diaCheckin]}.`}
        </Text>
        <Text style={[s.suave, { textAlign: 'center' }]}>
          Gasto hoy: {r.gastoActual} kcal{r.ultimoCheckin ? ` · la meta usa ${r.gasto} kcal` : ''}
        </Text>
        <View style={{ alignSelf: 'stretch' }}>
          <Boton texto={pendiente ? 'Hacer check-in' : 'Repetir check-in'} secundario={!pendiente} alPresionar={() => router.push('/checkin')} />
        </View>
      </Tarjeta>

      <TituloSeccion texto="Día del check-in" />
      <View style={[s.fila, { backgroundColor: colores.tarjetaAlta, borderRadius: 999, padding: 3 }]}>
        {['D', 'L', 'M', 'X', 'J', 'V', 'S'].map((d, i) => (
          <Pastilla key={d} texto={d} activa={datos.ajustes.diaCheckin === i} alPresionar={() => guardarAjustes({ diaCheckin: i })} />
        ))}
      </View>

      <TituloSeccion texto="Datos" />
      <View style={[s.fila, { gap: 8 }]}>
        <View style={{ flex: 1 }}><Boton texto="Gasto" secundario alPresionar={() => router.push('/gasto')} /></View>
        <View style={{ flex: 1 }}><Boton texto="Historial" secundario alPresionar={() => router.push('/historial-metas')} /></View>
        <View style={{ flex: 1 }}><Boton texto="Días" secundario alPresionar={() => router.push('/dias')} /></View>
      </View>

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
            <Text style={{ color: colores.texto, fontSize: 22 }}>{perfil.pesoMetaKg != null ? peso(perfil.pesoMetaKg) : '—'}</Text>
            <Text style={s.suave}>Peso meta</Text>
          </View>
          <View>
            <Text style={{ color: colores.texto, fontSize: 22 }}>
              {perfil.objetivo === 'mantener' || !kg ? '—' : `${perfil.objetivo === 'bajar' ? '−' : '+'}${peso(ritmoKgSemana(perfil, kg), { dec: 2 })}`}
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

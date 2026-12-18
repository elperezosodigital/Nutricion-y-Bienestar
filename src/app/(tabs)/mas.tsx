import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Encabezado, s, TituloSeccion } from '../../components/ui';
import { exportarDatos } from '../../lib/exportar';
import { hoy } from '../../lib/fechas';
import { useDatos } from '../../lib/store';
import { colores } from '../../lib/theme';

type Icono = ComponentProps<typeof Ionicons>['name'];

function Fila({ icono, texto, detalle, alPresionar }: { icono: Icono; texto: string; detalle?: string; alPresionar?: () => void }) {
  return (
    <Pressable onPress={alPresionar} style={[s.fila, { padding: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: colores.borde }]}>
      <Ionicons name={icono} size={20} color={colores.texto} />
      <Text style={[s.texto, { flex: 1 }]}>{texto}</Text>
      {detalle ? <Text style={s.suave}>{detalle}</Text> : null}
      {alPresionar ? <Ionicons name="chevron-forward" size={16} color={colores.textoSuave} /> : null}
    </Pressable>
  );
}

export default function Mas() {
  const { datos, borrarTodo, guardarAjustes } = useDatos();
  const arriba = useSafeAreaInsets().top;

  const confirmarBorrado = () =>
    Alert.alert('Borrar todos los datos', 'Se borran comidas, pesajes, alimentos propios y perfil de este teléfono. No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar todo', style: 'destructive', onPress: borrarTodo },
    ]);

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingTop: arriba + 8 }]}>
      <Encabezado texto="Más" />
      <View style={{ backgroundColor: colores.tarjeta, borderRadius: 12 }}>
        <Fila icono="person-circle-outline" texto="Perfil" alPresionar={() => router.push('/perfil')} />
        <Fila icono="people-outline" texto="Cuenta y pareja" alPresionar={() => router.push('/cuenta')} />
        <Fila icono="git-compare-outline" texto="Comparar con mi pareja" alPresionar={() => router.push('/pareja')} />
        <Fila icono="heart-outline" texto="Apple Salud" detalle={datos.ajustes.saludActiva ? 'Conectada' : 'Apagada'} alPresionar={() => router.push('/salud')} />
        <Fila icono="notifications-outline" texto="Notificaciones" alPresionar={() => router.push('/notificaciones')} />
        <Fila icono="moon-outline" texto="Sueño" alPresionar={() => router.push('/sueno')} />
        <Fila
          icono="cloud-upload-outline"
          texto="Copia de seguridad"
          detalle={datos.ajustes.respaldoICloud ? (datos.ajustes.ultimoRespaldo.icloud ? 'iCloud, al día' : 'iCloud') : 'Apagada'}
          alPresionar={() => router.push('/respaldo')}
        />
        <Fila icono="pause-circle-outline" texto="Modo pausa" detalle={datos.pausa ? 'Activo' : 'Enfermo, lesión, viaje'} alPresionar={() => router.push('/pausa')} />
        <Fila icono="walk-outline" texto="Actividad y entrenamientos" alPresionar={() => router.push('/actividad')} />
        <Fila
          icono="speedometer-outline"
          texto="Peso"
          detalle={datos.ajustes.unidadPeso === 'kg' ? 'kg primero, también lb' : 'lb primero, también kg'}
          alPresionar={() => guardarAjustes({ unidadPeso: datos.ajustes.unidadPeso === 'kg' ? 'lb' : 'kg' })}
        />
        <Fila icono="lock-closed-outline" texto="Qué comparto con mi pareja" alPresionar={() => router.push('/privacidad')} />
        {datos.perfil.sexo === 'mujer' ? <Fila icono="flower-outline" texto="Ciclo menstrual" detalle={datos.ajustes.ciclo.activo ? 'Activo' : 'Apagado'} alPresionar={() => router.push('/ciclo')} /> : null}
      </View>

      <TituloSeccion texto="Datos" />
      <View style={{ backgroundColor: colores.tarjeta, borderRadius: 12 }}>
        <Fila icono="scale-outline" texto="Peso en báscula" alPresionar={() => router.push('/pesaje')} />
        <Fila icono="barbell-outline" texto="Ejercicio y gym" alPresionar={() => router.push('/ejercicio')} />
        <Fila icono="water-outline" texto="Agua y ayuno" alPresionar={() => router.push('/agua')} />
        <Fila icono="calendar-outline" texto="Plan de comidas y lista de compras" alPresionar={() => router.push('/plan-semanal')} />
        <Fila icono="trending-up-outline" texto="Progreso" alPresionar={() => router.push('/progreso')} />
        <Fila icono="pulse-outline" texto="Actividad y anillos" alPresionar={() => router.push('/actividad')} />
        <Fila icono="chatbubbles-outline" texto="Entrenador con IA" alPresionar={() => router.push('/entrenador')} />
        <Fila icono="newspaper-outline" texto="Resumen de la semana" alPresionar={() => router.push('/resumen-semanal')} />
        <Fila icono="sparkles-outline" texto="Resumen del año" alPresionar={() => router.push('/anio')} />
        <Fila icono="git-commit-outline" texto="Antes y después" alPresionar={() => router.push('/linea-tiempo')} />
        <Fila icono="body-outline" texto="Medidas y fotos de progreso" alPresionar={() => router.push('/medidas')} />
        <Fila icono="list-outline" texto="Datos de nutrición por día" alPresionar={() => router.push('/dias')} />
        <Fila icono="grid-outline" texto="Personalizar el Panel" alPresionar={() => router.push('/personalizar-panel')} />
        <Fila
          icono="share-outline"
          texto="Exportar datos (CSV)"
          alPresionar={() => exportarDatos(datos, hoy()).catch(e => Alert.alert('No se pudo exportar', e instanceof Error ? e.message : ''))}
        />
        <Fila icono="trash-outline" texto="Borrar todos los datos" alPresionar={confirmarBorrado} />
      </View>

      <Text style={[s.suave, { textAlign: 'center', marginTop: 16 }]}>Versión {Constants.expoConfig?.version ?? '0.1.0'}</Text>
    </ScrollView>
  );
}

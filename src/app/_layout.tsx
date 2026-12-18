import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';

import { useSincronizarNube } from '../lib/sincronizarNube';
import { useSincronizarSalud } from '../lib/sincronizarSalud';
import { useAvisos } from '../lib/usarAvisos';
import { useRespaldo } from '../lib/usarRespaldo';
import { ProveedorDatos } from '../lib/store';
import { colores } from '../lib/theme';

function SincronizarSalud() {
  useSincronizarSalud();
  useSincronizarNube();
  useAvisos();
  useRespaldo();
  return null;
}

export default function Raiz() {
  return (
    <ProveedorDatos>
      <SincronizarSalud />
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colores.fondo },
          headerTintColor: colores.texto,
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: colores.fondo },
          headerBackTitle: 'Atrás',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="agregar" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="pesaje" options={{ title: 'Peso en báscula' }} />
        <Stack.Screen name="programa" options={{ title: 'Editar programa' }} />
        <Stack.Screen name="perfil" options={{ title: 'Perfil' }} />
        <Stack.Screen name="privacidad" options={{ title: 'Qué comparto' }} />
        <Stack.Screen name="ciclo" options={{ title: 'Ciclo menstrual' }} />
        <Stack.Screen name="anio" options={{ title: 'Resumen del año' }} />
        <Stack.Screen name="agua" options={{ title: 'Agua y ayuno' }} />
        <Stack.Screen name="discos" options={{ title: 'Calculadora de discos' }} />
        <Stack.Screen name="habitos-sueno" options={{ title: 'Diario de hábitos' }} />
        <Stack.Screen name="pausa" options={{ title: 'Modo pausa' }} />
        <Stack.Screen name="respaldo" options={{ title: 'Copia de seguridad' }} />
        <Stack.Screen name="plan-semanal" options={{ title: 'Plan de la semana' }} />
        <Stack.Screen name="salud" options={{ title: 'Apple Salud' }} />
        <Stack.Screen name="sueno" options={{ title: 'Sueño' }} />
        <Stack.Screen name="actividad" options={{ title: 'Actividad' }} />
        <Stack.Screen name="escanear" options={{ title: 'Escanear', presentation: 'modal' }} />
        <Stack.Screen name="checkin" options={{ title: 'Check-in semanal' }} />
        <Stack.Screen name="gasto" options={{ title: 'Gasto energético' }} />
        <Stack.Screen name="historial-metas" options={{ title: 'Historial de metas' }} />
        <Stack.Screen name="dias" options={{ title: 'Datos de nutrición' }} />
        <Stack.Screen name="medidas" options={{ title: 'Medidas y fotos' }} />
        <Stack.Screen name="progreso" options={{ title: 'Progreso' }} />
        <Stack.Screen name="cuenta" options={{ title: 'Cuenta y pareja' }} />
        <Stack.Screen name="pareja" options={{ title: 'Pareja' }} />
        <Stack.Screen name="nutrientes" options={{ title: 'Nutrientes del día' }} />
        <Stack.Screen name="personalizar-panel" options={{ title: 'Personalizar el Panel' }} />
        <Stack.Screen name="ejercicio" options={{ title: 'Ejercicio' }} />
        <Stack.Screen name="entrenar" options={{ title: 'Entrenando', gestureEnabled: false }} />
        <Stack.Screen name="ejercicios" options={{ title: 'Ejercicios' }} />
        <Stack.Screen name="ejercicio-detalle" options={{ title: 'Ejercicio' }} />
        <Stack.Screen name="rutina" options={{ title: 'Rutina' }} />
        <Stack.Screen name="sesion" options={{ title: 'Entrenamiento' }} />
        <Stack.Screen name="entreno-reloj" options={{ title: 'Entrenamiento' }} />
        <Stack.Screen name="tendencias" options={{ title: 'Tendencias' }} />
        <Stack.Screen name="medallas" options={{ title: 'Medallas' }} />
        <Stack.Screen name="vitales" options={{ title: 'Corazón y recuperación' }} />
        <Stack.Screen name="linea-tiempo" options={{ title: 'Antes y después' }} />
        <Stack.Screen name="notificaciones" options={{ title: 'Notificaciones' }} />
        <Stack.Screen name="preparar" options={{ title: 'Preparar rutina' }} />
        <Stack.Screen name="entrenador" options={{ title: 'Entrenador' }} />
        <Stack.Screen name="resumen-semanal" options={{ title: 'Resumen de la semana' }} />
      </Stack>
    </ProveedorDatos>
  );
}

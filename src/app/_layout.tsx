import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';

import { ProveedorDatos } from '../lib/store';
import { colores } from '../lib/theme';

export default function Raiz() {
  return (
    <ProveedorDatos>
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
      </Stack>
    </ProveedorDatos>
  );
}

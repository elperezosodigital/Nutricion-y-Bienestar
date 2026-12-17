import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { View, type ColorValue } from 'react-native';

import { colores } from '../../lib/theme';

type NombreIcono = keyof typeof Ionicons.glyphMap;

const icono = (nombre: NombreIcono) => ({ color, size }: { color: ColorValue; size: number }) => (
  <Ionicons name={nombre} color={color as string} size={size - 2} />
);

export default function Pestanas() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colores.fondo, borderTopColor: colores.borde },
        tabBarActiveTintColor: colores.texto,
        tabBarInactiveTintColor: colores.textoSuave,
        tabBarLabelStyle: { fontSize: 10 },
        sceneStyle: { backgroundColor: colores.fondo },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Panel', tabBarIcon: icono('grid-outline') }} />
      <Tabs.Screen name="registro" options={{ title: 'Registro', tabBarIcon: icono('nutrition-outline') }} />
      <Tabs.Screen
        name="nuevo"
        options={{
          title: '',
          tabBarIcon: () => (
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colores.principal, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="add" size={26} color={colores.principalTexto} />
            </View>
          ),
        }}
        listeners={{
          tabPress: e => {
            e.preventDefault();
            router.push('/agregar');
          },
        }}
      />
      <Tabs.Screen name="estrategia" options={{ title: 'Estrategia', tabBarIcon: icono('git-network-outline') }} />
      <Tabs.Screen name="mas" options={{ title: 'Más', tabBarIcon: icono('ellipsis-horizontal-circle-outline') }} />
    </Tabs>
  );
}

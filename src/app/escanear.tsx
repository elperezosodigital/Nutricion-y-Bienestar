import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Boton, s, Tarjeta } from '../components/ui';
import { buscarCodigo } from '../lib/openFoodFacts';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

export default function Escanear() {
  const params = useLocalSearchParams<{ fecha?: string; hora?: string }>();
  const { datos, guardarAlimento } = useDatos();
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [estado, setEstado] = useState<'buscando' | 'leyendo' | 'noEncontrado'>('buscando');
  const ocupado = useRef(false);

  const abrirEnAgregar = (alimentoId: string) =>
    router.replace({ pathname: '/agregar', params: { ...params, alimentoId } });

  const alLeer = async (codigo: string) => {
    if (ocupado.current) return;
    ocupado.current = true;
    const conocido = datos.misAlimentos.find(a => a.codigo === codigo);
    if (conocido) {
      abrirEnAgregar(conocido.id);
      return;
    }
    setEstado('leyendo');
    try {
      const producto = await buscarCodigo(codigo);
      if (producto) {
        abrirEnAgregar(guardarAlimento(producto).id);
        return;
      }
    } catch {
      // Sin internet: se trata como no encontrado.
    }
    setEstado('noEncontrado');
  };

  if (!permiso) return <View style={s.pantalla} />;
  if (!permiso.granted) {
    return (
      <View style={[s.pantalla, s.contenido]}>
        <Tarjeta estilo={{ gap: 12 }}>
          <Text style={s.texto}>Para escanear códigos de barras necesito usar la cámara.</Text>
          <Boton texto="Permitir cámara" alPresionar={pedirPermiso} />
        </Tarjeta>
      </View>
    );
  }

  return (
    <View style={s.pantalla}>
      {estado === 'buscando' ? (
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={r => alLeer(r.data)}
        />
      ) : null}
      {estado === 'leyendo' ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <ActivityIndicator color={colores.texto} />
          <Text style={s.texto}>Buscando el producto…</Text>
        </View>
      ) : null}
      {estado === 'noEncontrado' ? (
        <View style={s.contenido}>
          <Tarjeta estilo={{ gap: 12 }}>
            <Text style={s.texto}>No encontré ese producto en Open Food Facts.</Text>
            <Text style={s.suave}>Podés crearlo en Biblioteca con los datos de la etiqueta, o tomarle una foto con IA.</Text>
            <Boton texto="Escanear otro" alPresionar={() => { ocupado.current = false; setEstado('buscando'); }} />
            <Boton texto="Volver" secundario alPresionar={() => router.back()} />
          </Tarjeta>
        </View>
      ) : null}
    </View>
  );
}

import Ionicons from '@expo/vector-icons/Ionicons';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useRef, useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';

import { colores } from '../lib/theme';

/** Botón de micrófono: dicta en español y entrega el texto al terminar. */
export function BotonVoz({ alTerminar }: { alTerminar: (texto: string) => void }) {
  const [escuchando, setEscuchando] = useState(false);
  const [parcial, setParcial] = useState('');
  const final = useRef('');

  useSpeechRecognitionEvent('result', e => {
    const t = e.results[0]?.transcript ?? '';
    setParcial(t);
    if (e.isFinal) final.current = t;
  });
  useSpeechRecognitionEvent('end', () => {
    setEscuchando(false);
    const t = (final.current || parcial).trim();
    setParcial('');
    final.current = '';
    if (t) alTerminar(t);
  });
  useSpeechRecognitionEvent('error', e => {
    setEscuchando(false);
    if (e.error !== 'no-speech' && e.error !== 'aborted') Alert.alert('No se pudo escuchar', e.message);
  });

  const alternar = async () => {
    if (escuchando) return ExpoSpeechRecognitionModule.stop();
    try {
      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) return Alert.alert('Sin dictado', 'Este dispositivo no tiene reconocimiento de voz.');
      const p = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!p.granted) return Alert.alert('Sin permiso', 'Activá el micrófono y el reconocimiento de voz para NutriDúo en Ajustes.');
      final.current = '';
      setEscuchando(true);
      ExpoSpeechRecognitionModule.start({ lang: 'es-CR', interimResults: true, continuous: false, addsPunctuation: true });
    } catch (e) {
      setEscuchando(false);
      Alert.alert('No se pudo escuchar', e instanceof Error ? e.message : '');
    }
  };

  return (
    <Pressable
      onPress={alternar}
      accessibilityLabel={escuchando ? 'Dejar de escuchar' : 'Dictar con la voz'}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: escuchando ? colores.peligro : colores.tarjetaAlta, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 }}
    >
      <Ionicons name={escuchando ? 'stop' : 'mic'} size={18} color={colores.texto} />
      <Text style={{ color: colores.texto, flexShrink: 1 }} numberOfLines={2}>{escuchando ? parcial || 'Escuchando… decí lo que comiste' : 'Decilo con la voz'}</Text>
    </Pressable>
  );
}

import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, monospacedDigit, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

export interface PropsDescanso {
  /** Milisegundos (epoch) en que empezó y termina el descanso. */
  desde: number;
  hasta: number;
  ejercicio: string;
  serie: string;
}

/** Descanso entre series en la pantalla de bloqueo y en la Dynamic Island. */
const DescansoNutriDuo = (p: PropsDescanso, env: LiveActivityEnvironment) => {
  'widget';
  const intervalo = { lower: new Date(p.desde), upper: new Date(p.hasta) };
  const terminado = env.isStale === true;
  return {
    banner: (
      <HStack modifiers={[padding({ all: 14 })]}>
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle('#9A9A9A')]}>{terminado ? 'Descanso terminado' : 'Descanso'}</Text>
          <Text modifiers={[font({ size: 17, weight: 'semibold' })]}>{p.ejercicio}</Text>
          <Text modifiers={[font({ size: 13 }), foregroundStyle('#9A9A9A')]}>{p.serie}</Text>
        </VStack>
        <Spacer />
        {terminado ? (
          <Text modifiers={[font({ size: 34, weight: 'bold', design: 'rounded' }), foregroundStyle('#5DBB7A')]}>¡Ya!</Text>
        ) : (
          <Text timerInterval={intervalo} countsDown modifiers={[font({ size: 40, weight: 'bold', design: 'rounded' }), monospacedDigit(), foregroundStyle('#5DBB7A')]} />
        )}
      </HStack>
    ),
    compactLeading: <Text modifiers={[foregroundStyle('#5DBB7A')]}>⏱</Text>,
    compactTrailing: <Text timerInterval={intervalo} countsDown modifiers={[monospacedDigit(), foregroundStyle('#5DBB7A')]} />,
    minimal: <Text timerInterval={intervalo} countsDown modifiers={[font({ size: 12 }), monospacedDigit()]} />,
    expandedLeading: <Text modifiers={[font({ size: 15, weight: 'semibold' })]}>{p.ejercicio}</Text>,
    expandedTrailing: <Text timerInterval={intervalo} countsDown modifiers={[font({ size: 28, weight: 'bold' }), monospacedDigit(), foregroundStyle('#5DBB7A')]} />,
    expandedBottom: <Text modifiers={[foregroundStyle('#9A9A9A')]}>{p.serie}</Text>,
  };
};

export const actividadDescanso = createLiveActivity<PropsDescanso>('DescansoNutriDuo', DescansoNutriDuo);

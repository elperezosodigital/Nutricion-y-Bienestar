import { Gauge, HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, gaugeStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export interface PropsMacros {
  kcalFalta: number;
  kcalMeta: number;
  kcalComidas: number;
  protFalta: number;
  protMeta: number;
  actualizado: string;
}

/** Widget de inicio y de pantalla de bloqueo: calorías y proteína que faltan hoy. */
const NutriDuoMacros = (p: PropsMacros, env: WidgetEnvironment) => {
  'widget';
  const avance = p.kcalMeta ? Math.min(1, p.kcalComidas / p.kcalMeta) : 0;
  if (env.widgetFamily === 'accessoryInline') {
    return <Text>{`${p.kcalFalta} kcal · ${p.protFalta} g prot`}</Text>;
  }
  if (env.widgetFamily === 'accessoryCircular') {
    return (
      <Gauge value={avance} min={0} max={1} currentValueLabel={<Text>{String(p.kcalFalta)}</Text>} modifiers={[gaugeStyle('circularCapacity')]}>
        <Text>kcal</Text>
      </Gauge>
    );
  }
  if (env.widgetFamily === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 13, weight: 'semibold' })]}>NutriDúo</Text>
        <Text modifiers={[font({ size: 15, weight: 'bold' })]}>{`${p.kcalFalta} kcal`}</Text>
        <Text modifiers={[font({ size: 12 })]}>{`${p.protFalta} g de proteína`}</Text>
      </VStack>
    );
  }
  const grande = env.widgetFamily === 'systemMedium';
  return (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 4 }), containerBackground('#1E1E1E', 'widget')]}>
      <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle('#9A9A9A')]}>Te falta hoy</Text>
      <HStack spacing={12}>
        <VStack alignment="leading" spacing={0}>
          <Text modifiers={[font({ size: grande ? 34 : 30, weight: 'bold', design: 'rounded' }), foregroundStyle('#4D8DF7')]}>{String(p.kcalFalta)}</Text>
          <Text modifiers={[font({ size: 12 }), foregroundStyle('#9A9A9A')]}>{`kcal de ${p.kcalMeta}`}</Text>
        </VStack>
        {grande ? <Spacer /> : null}
        {grande ? (
          <VStack alignment="leading" spacing={0}>
            <Text modifiers={[font({ size: 30, weight: 'bold', design: 'rounded' }), foregroundStyle('#EF6F57')]}>{`${p.protFalta} g`}</Text>
            <Text modifiers={[font({ size: 12 }), foregroundStyle('#9A9A9A')]}>{`proteína de ${p.protMeta} g`}</Text>
          </VStack>
        ) : null}
      </HStack>
      {grande ? null : <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle('#EF6F57')]}>{`${p.protFalta} g proteína`}</Text>}
      <Gauge value={avance} min={0} max={1} modifiers={[gaugeStyle('linearCapacity'), foregroundStyle('#4D8DF7')]} />
    </VStack>
  );
};

export const widgetMacros = createWidget<PropsMacros>('NutriDuoMacros', NutriDuoMacros, {
  kcalFalta: 0,
  kcalMeta: 0,
  kcalComidas: 0,
  protFalta: 0,
  protMeta: 0,
  actualizado: '',
});

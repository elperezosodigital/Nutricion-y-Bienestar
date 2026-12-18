import { ScrollView, Text } from 'react-native';

import { Boton, Opcion, s, Tarjeta } from '../components/ui';
import { NOMBRE_PAUSA } from '../lib/bienestar';
import { fechaLarga, hoy, sumarDias } from '../lib/fechas';
import { useDatos } from '../lib/store';
import type { TipoPausa } from '../lib/types';

const DETALLE: Record<TipoPausa, string> = {
  enfermo: 'Meta en mantenimiento, sin subir pesos y sin presión de anillos.',
  lesion: 'Las rutinas no suben peso; entrená solo lo que no duela.',
  viaje: 'La racha no se corta aunque registres menos.',
  descanso: 'Unos días libres sin perder la racha.',
};

export default function Pausa() {
  const { datos, actualizar } = useDatos();
  const p = datos.pausa;
  const empezar = (tipo: TipoPausa) => actualizar(d => ({ ...d, pausa: { tipo, desde: hoy(), hasta: null } }));
  const terminar = () =>
    actualizar(d => (d.pausa ? { ...d, pausa: null, pausas: [...d.pausas, { ...d.pausa, hasta: sumarDias(hoy(), -1) >= d.pausa.desde ? sumarDias(hoy(), -1) : d.pausa.desde }].slice(-30) } : d));

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { gap: 12 }]}>
      {p ? (
        <Tarjeta estilo={{ gap: 8 }}>
          <Text style={[s.texto, { fontSize: 20, fontWeight: '700' }]}>En pausa: {NOMBRE_PAUSA[p.tipo]}</Text>
          <Text style={s.suave}>Desde {fechaLarga(p.desde).toLowerCase()}. {DETALLE[p.tipo]}</Text>
          <Boton texto="Volver a la normalidad" alPresionar={terminar} />
        </Tarjeta>
      ) : (
        <>
          <Text style={s.suave}>
            ¿Enfermo, lesionado o de viaje? Mientras dure la pausa, tu racha y la de pareja no se cortan, las rutinas no te piden subir peso y la recuperación te sugiere ir suave.
          </Text>
          {(Object.keys(NOMBRE_PAUSA) as TipoPausa[]).map(t => (
            <Opcion key={t} titulo={NOMBRE_PAUSA[t]} detalle={DETALLE[t]} activa={false} alPresionar={() => empezar(t)} />
          ))}
        </>
      )}
      {datos.pausas.length ? <Text style={s.suave}>Pausas anteriores: {datos.pausas.slice(-5).map(x => `${NOMBRE_PAUSA[x.tipo]} (${fechaLarga(x.desde).toLowerCase()})`).join(', ')}</Text> : null}
    </ScrollView>
  );
}

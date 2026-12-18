import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { HABITOS, habitosDelDia, relacionesHabitos } from '../lib/bienestar';
import { hoy } from '../lib/fechas';
import { recuperacion } from '../lib/recuperacion';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

export default function HabitosSueno() {
  const { datos, actualizar } = useDatos();
  const f = hoy();
  const deHoy = habitosDelDia(datos, f);
  const manuales = datos.habitos[f] ?? [];
  const relaciones = useMemo(() => relacionesHabitos(datos, f, x => recuperacion(datos, x)?.puntaje ?? null), [datos, f]);

  const alternar = (k: string) =>
    actualizar(d => {
      const lista = d.habitos[f] ?? [];
      return { ...d, habitos: { ...d.habitos, [f]: lista.includes(k) ? lista.filter(x => x !== k) : [...lista, k] } };
    });

  const signo = (n: number) => `${n > 0 ? '+' : ''}${n}`;

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40, gap: 12 }]}>
      <TituloSeccion texto="Hoy" />
      <Text style={s.suave}>Algunos se marcan solos con lo que registrás (cena tarde, alcohol, café, entreno de noche). Los otros marcalos vos.</Text>
      <View style={[s.fila, { flexWrap: 'wrap' }]}>
        {HABITOS.map(h => (
          <Pastilla
            key={h.clave}
            texto={`${h.nombre}${h.auto && deHoy.includes(h.clave) && !manuales.includes(h.clave) ? ' (auto)' : ''}`}
            activa={deHoy.includes(h.clave)}
            alPresionar={() => alternar(h.clave)}
          />
        ))}
      </View>

      <TituloSeccion texto="Cómo se relacionan con tu sueño" />
      <Text style={s.suave}>
        Compara la noche después de cada hábito con las noches sin él, en los últimos 90 días. Hace falta al menos 5 días de cada lado. Es una relación, no prueba que una cosa cause la otra.
      </Text>
      {relaciones.map(r => (
        <Tarjeta key={r.clave} estilo={{ gap: 4 }}>
          <Text style={[s.texto, { fontWeight: '600' }]}>{r.nombre}</Text>
          {r.sueno == null && r.recuperacion == null ? (
            <Text style={s.suave}>Todavía no hay suficientes días ({r.dias} de 5 con este hábito).</Text>
          ) : (
            <>
              {r.sueno != null ? (
                <Text style={[s.texto, { color: r.sueno < -2 ? colores.peligro : r.sueno > 2 ? colores.carbos : colores.textoSuave }]}>
                  Puntaje de sueño: {signo(r.sueno)} puntos esas noches
                </Text>
              ) : null}
              {r.recuperacion != null ? (
                <Text style={[s.texto, { color: r.recuperacion < -2 ? colores.peligro : r.recuperacion > 2 ? colores.carbos : colores.textoSuave }]}>
                  Recuperación del día siguiente: {signo(r.recuperacion)} puntos
                </Text>
              ) : null}
            </>
          )}
        </Tarjeta>
      ))}
    </ScrollView>
  );
}

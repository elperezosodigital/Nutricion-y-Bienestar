import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Boton, Campo, Opcion, Pastilla, s } from '../components/ui';
import { useDatos } from '../lib/store';
import type { Actividad, Perfil as TPerfil } from '../lib/types';

export default function Perfil() {
  const { datos, guardarPerfil } = useDatos();
  const [p, setP] = useState<TPerfil>(datos.perfil);
  const [edad, setEdad] = useState(String(p.edad));
  const [altura, setAltura] = useState(String(p.alturaCm));

  const guardar = () => {
    const e = Number(edad), a = Number(altura.replace(',', '.'));
    guardarPerfil({ ...p, nombre: p.nombre.trim(), edad: e > 0 ? e : p.edad, alturaCm: a > 0 ? a : p.alturaCm });
    router.back();
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
      <Campo etiqueta="Nombre" value={p.nombre} onChangeText={t => setP({ ...p, nombre: t })} />
      <Text style={s.etiqueta}>Sexo</Text>
      <View style={s.fila}>
        <Pastilla texto="Hombre" activa={p.sexo === 'hombre'} alPresionar={() => setP({ ...p, sexo: 'hombre' })} />
        <Pastilla texto="Mujer" activa={p.sexo === 'mujer'} alPresionar={() => setP({ ...p, sexo: 'mujer' })} />
      </View>
      <View style={[s.fila, { gap: 8 }]}>
        <Campo etiqueta="Edad" unidad="años" keyboardType="number-pad" value={edad} onChangeText={setEdad} />
        <Campo etiqueta="Altura" unidad="cm" keyboardType="decimal-pad" value={altura} onChangeText={setAltura} />
      </View>
      <Text style={s.tituloSeccion}>Actividad diaria</Text>
      {([
        ['sedentaria', 'Sedentaria', 'Trabajo de escritorio, poco ejercicio'],
        ['ligera', 'Ligera', 'Ejercicio 1 a 3 días por semana'],
        ['moderada', 'Moderada', 'Ejercicio 3 a 5 días por semana'],
        ['alta', 'Alta', 'Ejercicio intenso casi todos los días'],
      ] as [Actividad, string, string][]).map(([v, t, d]) => (
        <Opcion key={v} titulo={t} detalle={d} activa={p.actividad === v} alPresionar={() => setP({ ...p, actividad: v })} />
      ))}
      <Text style={s.suave}>La actividad solo se usa para el primer cálculo; después manda lo que comés y lo que pesás.</Text>
      <Boton texto="Guardar" alPresionar={guardar} />
    </ScrollView>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { s, Tarjeta, TituloSeccion } from '../components/ui';
import { pesoTendencia } from '../lib/calculos';
import { buscarEjercicio, volumenSesion } from '../lib/ejercicios';
import { resumenesDiarios, type ResumenDia } from '../lib/estadisticas';
import { hoy } from '../lib/fechas';
import { horasMin, miles } from '../lib/formato';
import { guardarMiPerfil, nubeDisponible, perfilPareja, resumenesDe, sesionActual } from '../lib/nube';
import { rachaPareja } from '../lib/pareja';
import { historialCompleto, minutosItem } from '../lib/resumenEjercicio';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { peso, pesoEntero } from '../lib/unidades';

interface Anio {
  diasRegistrados: number;
  entrenos: number;
  minutos: number;
  pasos: number;
  cambioPeso: number | null;
  suenoProm: number | null;
}

function resumir(dias: ResumenDia[]): Anio {
  const pesos = dias.filter(x => x.pesoTendencia != null).map(x => x.pesoTendencia as number);
  const suenos = dias.filter(x => x.suenoMin).map(x => x.suenoMin as number);
  return {
    diasRegistrados: dias.filter(x => x.registro || x.kcal != null).length,
    entrenos: dias.reduce((t, x) => t + (x.entrenos ?? 0), 0),
    minutos: dias.reduce((t, x) => t + (x.misionMin ?? 0), 0),
    pasos: dias.reduce((t, x) => t + (x.pasos ?? 0), 0),
    cambioPeso: pesos.length > 1 ? Math.round((pesos[pesos.length - 1] - pesos[0]) * 10) / 10 : null,
    suenoProm: suenos.length ? Math.round(suenos.reduce((a, b) => a + b, 0) / suenos.length) : null,
  };
}

function Dato({ titulo, valor, color }: { titulo: string; valor: string; color?: string }) {
  return (
    <View style={{ width: '48%', backgroundColor: colores.tarjetaAlta, borderRadius: 10, padding: 12, gap: 2 }}>
      <Text style={[s.texto, { fontSize: 20, fontWeight: '700', color: color ?? colores.texto }]}>{valor}</Text>
      <Text style={s.suave}>{titulo}</Text>
    </View>
  );
}

export default function ResumenAnio() {
  const { datos } = useDatos();
  const anio = hoy().slice(0, 4);
  const desde = `${anio}-01-01`;
  const mios = useMemo(() => resumenesDiarios(datos, desde, hoy()), [datos, desde]);
  const yo = resumir(mios);
  const [suyos, setSuyos] = useState<ResumenDia[] | null>(null);
  const [nombreP, setNombreP] = useState('');
  const [cargando, setCargando] = useState(nubeDisponible());

  useEffect(() => {
    if (!nubeDisponible()) return;
    (async () => {
      try {
        if (!(await sesionActual())) return;
        const p = await guardarMiPerfil(datos.perfil.nombre);
        if (!p.pareja_id) return;
        setNombreP((await perfilPareja(p.pareja_id))?.nombre ?? 'Tu pareja');
        setSuyos(await resumenesDe(p.pareja_id, desde, hoy()));
      } catch {
        // sin conexión: solo lo propio
      } finally {
        setCargando(false);
      }
    })();
  }, [datos.perfil.nombre, desde]);

  // Datos locales que no salen del teléfono
  const sesiones = datos.sesiones.filter(x => x.fin && x.inicio.slice(0, 4) === anio);
  const volumen = sesiones.reduce((t, x) => t + volumenSesion(x), 0);
  const conteo = new Map<string, number>();
  sesiones.forEach(x => x.ejercicios.forEach(e => conteo.set(e.ejercicioId, (conteo.get(e.ejercicioId) ?? 0) + 1)));
  const favoritoEj = [...conteo.entries()].sort((a, b) => b[1] - a[1])[0];
  const comidas = new Map<string, number>();
  datos.entradas.filter(e => e.fecha >= desde).forEach(e => comidas.set(e.nombre, (comidas.get(e.nombre) ?? 0) + 1));
  const comidaFav = [...comidas.entries()].sort((a, b) => b[1] - a[1])[0];
  const minutos = historialCompleto(datos).filter(x => x.fecha >= desde).reduce((t, x) => t + minutosItem(x), 0);
  const tend = pesoTendencia(datos.pesajes).filter(t => t.fecha >= desde);

  const ellos = suyos ? resumir(suyos) : null;
  const racha = suyos ? rachaPareja(mios, suyos, hoy()) : null;
  const juntos = suyos ? mios.filter(x => x.registro && suyos.find(y => y.fecha === x.fecha)?.registro).length : 0;

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40, gap: 12 }]}>
      <Text style={[s.texto, { fontSize: 28, fontWeight: '800' }]}>Tu {anio}</Text>
      <View style={[s.fila, { flexWrap: 'wrap', gap: 8 }]}>
        <Dato titulo="días registrados" valor={`${yo.diasRegistrados}`} />
        <Dato titulo="entrenos" valor={`${historialCompleto(datos).filter(x => x.fecha >= desde).length}`} />
        <Dato titulo="minutos de ejercicio" valor={miles(minutos)} />
        <Dato titulo="levantado en el gym" valor={pesoEntero(volumen).split(' (')[0]} />
        <Dato titulo="pasos" valor={miles(yo.pasos)} />
        <Dato titulo="sueño promedio" valor={yo.suenoProm ? horasMin(yo.suenoProm) : '—'} />
        {tend.length > 1 ? <Dato titulo="cambio de peso" valor={peso(tend[tend.length - 1].kg - tend[0].kg, { signo: true }).split(' (')[0]} color={colores.carbos} /> : null}
      </View>
      <Tarjeta estilo={{ gap: 6 }}>
        {favoritoEj ? <Text style={s.texto}>Tu ejercicio más hecho: {buscarEjercicio(favoritoEj[0], datos.misEjercicios).nombre} ({favoritoEj[1]} veces).</Text> : null}
        {comidaFav ? <Text style={s.texto}>Lo que más registraste: {comidaFav[0]} ({comidaFav[1]} veces).</Text> : null}
        <Text style={s.suave}>Esto se calcula en tu teléfono; no se comparte.</Text>
      </Tarjeta>

      <TituloSeccion texto="Los dos" />
      {cargando ? (
        <ActivityIndicator color={colores.principal} />
      ) : ellos ? (
        <>
          <View style={[s.fila, { flexWrap: 'wrap', gap: 8 }]}>
            <Dato titulo="días registrando juntos" valor={`${juntos}`} color={colores.grasa} />
            {racha ? <Dato titulo="racha actual de pareja" valor={`${racha.dias} días`} color={colores.grasa} /> : null}
            <Dato titulo={`entrenos de ${nombreP}`} valor={ellos.entrenos ? `${ellos.entrenos}` : 'Privado'} />
            <Dato titulo={`pasos de ${nombreP}`} valor={ellos.pasos ? miles(ellos.pasos) : 'Privado'} />
            <Dato titulo="minutos juntos" valor={miles(yo.minutos + ellos.minutos)} />
            {ellos.cambioPeso != null ? <Dato titulo={`cambio de peso de ${nombreP}`} valor={peso(ellos.cambioPeso, { signo: true }).split(' (')[0]} /> : null}
          </View>
          <Text style={s.suave}>De {nombreP} solo se ve lo que eligió compartir.</Text>
        </>
      ) : (
        <Text style={s.suave}>Uní tu cuenta con tu pareja para ver el año de los dos.</Text>
      )}
    </ScrollView>
  );
}

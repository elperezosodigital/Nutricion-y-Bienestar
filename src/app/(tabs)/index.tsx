import { router } from 'expo-router';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnilloCalorias, Anillos, Barras, BarraMacro, MiniLinea } from '../../components/graficas';
import { Encabezado, Pastilla, s, Tarjeta, TituloSeccion } from '../../components/ui';
import { pesoTendencia } from '../../lib/calculos';
import { desdeFecha, hoy, sumarDias } from '../../lib/fechas';
import { calcularResumen, checkinPendiente, totalDelDia } from '../../lib/resumen';
import { metaDelDia } from '../../lib/metaEntreno';
import { semanaEjercicio } from '../../lib/resumenEjercicio';
import { avancesAnillos, pasosDe, rachaMover } from '../../lib/fitness';
import { colorRecuperacion, recuperacion } from '../../lib/recuperacion';
import { type SeccionPanel, useDatos } from '../../lib/store';
import { horasMin, miles } from '../../lib/formato';
import { colores } from '../../lib/theme';
import { peso1, unidadSecundaria } from '../../lib/unidades';
import { PreguntaCompartir } from '../../components/preguntaCompartir';
import { salud } from '../../lib/salud';
import { estadoCiclo, NOMBRE_FASE } from '../../lib/ciclo';
import { duracionAyuno } from '../../lib/ayuno';
import { NOMBRE_PAUSA, vitalesRaros } from '../../lib/bienestar';

const INICIAL_DIA = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export default function Panel() {
  const { datos } = useDatos();
  const arriba = useSafeAreaInsets().top;
  const [verRestante, setVerRestante] = useState(false);
  const fecha = hoy();
  const resumen = useMemo(() => calcularResumen(datos), [datos]);
  const total = totalDelDia(datos, fecha);
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(fecha, i - 6));
  const kcalSemana = semana.map(f => totalDelDia(datos, f).kcal);
  const tendencia = pesoTendencia(datos.pesajes)
    .slice(-7)
    .map(t => t.kg);
  const diasConPesaje = semana.filter(f => datos.pesajes.some(p => p.fecha === f)).length;
  const diasConComida = semana.filter(f => datos.entradas.some(e => e.fecha === f)).length;
  const metaHoy = metaDelDia(datos, fecha);
  const { meta } = metaHoy;
  const saludHoy = datos.salud[fecha];
  // iPad horizontal o Mac: secciones en dos columnas.
  const dosColumnas = useWindowDimensions().width >= 900;
  const visibles = datos.ajustes.panel.filter(p => p.visible);
  const cintura = datos.medidas
    .filter(m => m.cintura != null)
    .slice(-10)
    .map(m => m.cintura as number);
  const ultimaMedida = datos.medidas[datos.medidas.length - 1];
  const semanaEj = semanaEjercicio(datos, fecha);
  const fitHoy = datos.fitness[fecha];
  const pasosHoy = pasosDe(datos, fecha);
  const racha = rachaMover(datos, fecha);
  const rec = recuperacion(datos, fecha);
  const raros = vitalesRaros(datos, fecha);
  const ciclo = datos.perfil.sexo === 'mujer' && datos.ajustes.ciclo.activo ? estadoCiclo(datos.ciclo, datos.ajustes.ciclo, fecha) : null;

  const secciones: Record<SeccionPanel, ReactNode> = {
    agua: (
      <Pressable onPress={() => router.push('/agua')}>
        <Text style={s.tituloSeccion}>Agua y ayuno</Text>
        <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={s.texto}>💧 {miles(datos.agua[fecha] ?? 0)} / {miles(datos.ajustes.metaAguaMl)} ml</Text>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: colores.tarjetaAlta }}>
              <View style={{ height: 8, borderRadius: 4, width: `${Math.min(100, ((datos.agua[fecha] ?? 0) / datos.ajustes.metaAguaMl) * 100)}%`, backgroundColor: colores.calorias }} />
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.texto}>{datos.ayuno.inicio ? `⏱ ${duracionAyuno(datos.ayuno.inicio).horas} h ${String(duracionAyuno(datos.ayuno.inicio).minutos).padStart(2, '0')}` : 'Sin ayuno'}</Text>
            <Text style={s.suave}>{datos.ayuno.inicio ? `meta ${datos.ayuno.metaHoras} h` : 'Tocá para empezar'}</Text>
          </View>
        </Tarjeta>
      </Pressable>
    ),
    ciclo: ciclo ? (
      <Pressable onPress={() => router.push('/ciclo')}>
        <Text style={s.tituloSeccion}>Ciclo</Text>
        <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: colores.regla, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[s.texto, { fontWeight: '700' }]}>{ciclo.dia ?? '—'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.texto, { fontWeight: '600' }]}>{ciclo.fase ? `Fase ${NOMBRE_FASE[ciclo.fase].toLowerCase()}` : 'Registrá tu última regla'}</Text>
            <Text style={s.suave}>{ciclo.diasParaRegla != null ? `Regla en unos ${ciclo.diasParaRegla} días` : 'Tocá para empezar'}</Text>
          </View>
        </Tarjeta>
      </Pressable>
    ) : null,
    nutricion: (
      <>
        <Text style={s.tituloSeccion}>Nutrición diaria</Text>
        {metaHoy.motivo ? <Text style={[s.suave, { color: colores.carbos }]}>{metaHoy.motivo}</Text> : null}
        <Tarjeta estilo={{ alignItems: 'center', gap: 16 }}>
          <View style={[s.fila, { justifyContent: 'space-between', alignSelf: 'stretch' }]}>
            <View style={{ alignItems: 'center', width: 80 }}>
              <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>{Math.round(verRestante ? total.kcal : Math.max(meta.kcal - total.kcal, 0))}</Text>
              <Text style={s.suave}>{verRestante ? 'Consumidas' : 'Restantes'}</Text>
            </View>
            <AnilloCalorias consumido={total.kcal} meta={meta.kcal} verRestante={verRestante} />
            <View style={{ alignItems: 'center', width: 80 }}>
              <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>{meta.kcal}</Text>
              <Text style={s.suave}>Meta</Text>
            </View>
          </View>
          <View style={[s.fila, { alignSelf: 'stretch', gap: 16 }]}>
            <BarraMacro nombre="Proteína" valor={total.proteina} meta={meta.proteina} color={colores.proteina} verRestante={verRestante} />
            <BarraMacro nombre="Grasa" valor={total.grasa} meta={meta.grasa} color={colores.grasa} verRestante={verRestante} />
            <BarraMacro nombre="Carbos" valor={total.carbos} meta={meta.carbos} color={colores.carbos} verRestante={verRestante} />
          </View>
          <View style={[s.fila, { backgroundColor: colores.tarjetaAlta, borderRadius: 999, padding: 3 }]}>
            <Pastilla texto="Consumido" activa={!verRestante} alPresionar={() => setVerRestante(false)} />
            <Pastilla texto="Restante" activa={verRestante} alPresionar={() => setVerRestante(true)} />
          </View>
        </Tarjeta>
      </>
    ),
    analisis: (
      <>
        <TituloSeccion texto="Análisis" accion="Progreso" alPresionar={() => router.push('/progreso')} />
        <View style={[s.fila, { gap: 12 }]}>
          <Pressable style={{ flex: 1 }} onPress={() => router.push('/gasto')}>
            <Tarjeta estilo={{ gap: 6 }}>
              <Text style={s.texto}>Gasto energético</Text>
              <Text style={s.suave}>{resumen.gastoPorDatos ? 'Según tus datos' : 'Estimado inicial'}</Text>
              <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600', marginTop: 8 }}>
                {resumen.gastoActual} <Text style={s.suave}>kcal</Text>
              </Text>
            </Tarjeta>
          </Pressable>
          <Pressable style={{ flex: 1 }} onPress={() => router.push('/pesaje')}>
            <Tarjeta estilo={{ gap: 6 }}>
              <Text style={s.texto}>Tendencia de peso</Text>
              <Text style={s.suave}>Últimos 7 pesajes</Text>
              <MiniLinea valores={tendencia} color={colores.proteina} ancho={130} alto={30} puntos />
              <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>
                {resumen.pesoTendenciaKg ? peso1(resumen.pesoTendenciaKg) : '—'}{resumen.pesoTendenciaKg ? <Text style={s.suave}>{`  ${peso1(resumen.pesoTendenciaKg, unidadSecundaria())}`}</Text> : null}
              </Text>
            </Tarjeta>
          </Pressable>
        </View>
      </>
    ),
    salud: (
      <>
        <TituloSeccion texto="Salud y actividad" accion="Ver todo" alPresionar={() => router.push('/actividad')} />
        <View style={[s.fila, { gap: 12 }]}>
          <Pressable style={{ flex: 1 }} onPress={() => router.push('/actividad')}>
            <Tarjeta estilo={{ gap: 4 }}>
              <Text style={s.texto}>Pasos</Text>
              <Text style={s.suave}>Hoy</Text>
              <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600', marginTop: 6 }}>{saludHoy?.pasos != null ? miles(saludHoy.pasos) : '—'}</Text>
            </Tarjeta>
          </Pressable>
          <Pressable style={{ flex: 1 }} onPress={() => router.push('/actividad')}>
            <Tarjeta estilo={{ gap: 4 }}>
              <Text style={s.texto}>Calorías activas</Text>
              <Text style={s.suave}>Fitness, hoy</Text>
              <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600', marginTop: 6 }}>
                {saludHoy?.kcalActivas != null ? miles(saludHoy.kcalActivas) : '—'} <Text style={s.suave}>kcal</Text>
              </Text>
            </Tarjeta>
          </Pressable>
        </View>
        <View style={[s.fila, { gap: 12 }]}>
          <Pressable style={{ flex: 1 }} onPress={() => router.push('/sueno')}>
            <Tarjeta estilo={{ gap: 4 }}>
              <Text style={s.texto}>Sueño</Text>
              <Text style={s.suave}>Anoche</Text>
              <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600', marginTop: 6 }}>{saludHoy?.sueno?.total ? horasMin(saludHoy.sueno.total) : '—'}</Text>
            </Tarjeta>
          </Pressable>
          <Pressable style={{ flex: 1 }} onPress={() => router.push('/actividad')}>
            <Tarjeta estilo={{ gap: 4 }}>
              <Text style={s.texto}>Entrenamientos</Text>
              <Text style={s.suave}>Hoy</Text>
              <Text style={{ color: colores.texto, fontSize: 15, marginTop: 6 }} numberOfLines={2}>
                {saludHoy?.entrenamientos.length ? saludHoy.entrenamientos.map(e => `${e.tipo} ${e.minutos} min`).join(', ') : '—'}
              </Text>
            </Tarjeta>
          </Pressable>
        </View>
        {!datos.ajustes.saludActiva ? (
          <Pressable onPress={() => router.push('/salud')}>
            <Text style={[s.suave, { textAlign: 'center' }]}>Conectá Apple Salud en Más › Apple Salud para ver estos datos.</Text>
          </Pressable>
        ) : null}
      </>
    ),
    semana: (
      <>
        <TituloSeccion texto="Calorías de la semana" />
        <Tarjeta>
          <Barras valores={kcalSemana} etiquetas={semana.map(f => INICIAL_DIA[desdeFecha(f).getDay()])} color={colores.calorias} alto={110} ancho={300} />
        </Tarjeta>
      </>
    ),
    habitos: (
      <>
        <TituloSeccion texto="Hábitos" />
        <View style={[s.fila, { gap: 12 }]}>
          <Tarjeta estilo={{ flex: 1, gap: 4 }}>
            <Text style={s.texto}>Pesaje</Text>
            <Text style={{ color: colores.texto, fontSize: 18, fontWeight: '600' }}>
              {diasConPesaje}/7 <Text style={s.suave}>esta semana</Text>
            </Text>
          </Tarjeta>
          <Tarjeta estilo={{ flex: 1, gap: 4 }}>
            <Text style={s.texto}>Registro de comidas</Text>
            <Text style={{ color: colores.texto, fontSize: 18, fontWeight: '600' }}>
              {diasConComida}/7 <Text style={s.suave}>esta semana</Text>
            </Text>
          </Tarjeta>
        </View>
      </>
    ),
    medidas: (
      <>
        <TituloSeccion texto="Medidas" accion="Ver" alPresionar={() => router.push('/medidas')} />
        <Pressable onPress={() => router.push('/medidas')}>
          <Tarjeta estilo={{ gap: 4 }}>
            <Text style={s.texto}>Cintura</Text>
            <MiniLinea valores={cintura} color={colores.proteina} ancho={300} alto={36} puntos />
            <Text style={s.suave}>{ultimaMedida ? `Última: ${ultimaMedida.cintura ?? '—'} cm · ${ultimaMedida.fotos?.length ?? 0} fotos` : 'Anotá tus medidas y fotos de progreso.'}</Text>
          </Tarjeta>
        </Pressable>
      </>
    ),
    recuperacion: (
      <>
        <TituloSeccion texto="Recuperación" accion="Ver" alPresionar={() => router.push('/vitales')} />
        <Pressable onPress={() => router.push('/vitales')}>
          <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 5, borderColor: rec ? colorRecuperacion(rec.nivel) : colores.borde, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colores.texto, fontSize: 18, fontWeight: '800' }}>{rec?.puntaje ?? '—'}</Text>
            </View>
            <Text style={[s.texto, { flex: 1 }]}>{rec ? rec.mensaje : 'Con el sueño, la variabilidad y el pulso en reposo del reloj te digo si hoy toca darle duro o suave.'}</Text>
          </Tarjeta>
          {raros ? <Text style={[s.suave, { color: colores.peligro, marginTop: 6 }]}>⚠︎ {raros.mensaje}</Text> : null}
          {datos.sensaciones[fecha] == null ? <Text style={[s.suave, { marginTop: 6 }]}>¿Cómo te sentís hoy? Tocá para contarlo.</Text> : null}
        </Pressable>
      </>
    ),
    anillos: (
      <>
        <TituloSeccion texto="Anillos de actividad" accion="Ver" alPresionar={() => router.push('/actividad')} />
        <Pressable onPress={() => router.push('/actividad')}>
          <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Anillos avances={avancesAnillos(fitHoy)} tam={96} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ color: colores.mover, fontWeight: '600' }}>Moverse {fitHoy?.mover ?? '—'}/{fitHoy?.moverMeta ?? '—'} kcal</Text>
              <Text style={{ color: colores.ejercicioAnillo, fontWeight: '600' }}>Ejercicio {fitHoy?.ejercicio ?? '—'}/{fitHoy?.ejercicioMeta ?? '—'} min</Text>
              <Text style={{ color: colores.dePie, fontWeight: '600' }}>De pie {fitHoy?.dePie ?? '—'}/{fitHoy?.dePieMeta ?? '—'} h</Text>
              <Text style={s.suave}>{pasosHoy != null ? `${miles(pasosHoy)} pasos` : 'Pasos: activá Apple Salud'}{racha > 1 ? ` · racha ${racha} días` : ''}</Text>
            </View>
          </Tarjeta>
        </Pressable>
      </>
    ),
    ejercicio: (
      <>
        <TituloSeccion texto="Ejercicio" accion="Ver" alPresionar={() => router.push('/ejercicio')} />
        <Pressable onPress={() => router.push(datos.sesionActiva ? '/entrenar' : '/ejercicio')}>
          <Tarjeta estilo={{ gap: 8 }}>
            {datos.sesionActiva ? (
              <Text style={{ color: colores.carbos, fontWeight: '600' }}>Entrenamiento en curso: {datos.sesionActiva.nombre} · Continuar</Text>
            ) : null}
            <View style={[s.fila, { justifyContent: 'space-between' }]}>
              <View>
                <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>{semanaEj.entrenos}</Text>
                <Text style={s.suave}>entrenos (7 días)</Text>
              </View>
              <View>
                <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>{semanaEj.minutos}</Text>
                <Text style={s.suave}>minutos</Text>
              </View>
              <View>
                <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>{miles(semanaEj.kcal)}</Text>
                <Text style={s.suave}>kcal (reloj)</Text>
              </View>
            </View>
            <Barras valores={semanaEj.minutosPorDia} etiquetas={semanaEj.fechas.map(f => INICIAL_DIA[desdeFecha(f).getDay()])} color={colores.carbos} alto={70} ancho={300} />
          </Tarjeta>
        </Pressable>
      </>
    ),
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingTop: arriba + 8 }, dosColumnas && { maxWidth: 1200 }]}>
      <Encabezado texto="Panel" />

      {checkinPendiente(datos) && (datos.entradas.length > 0 || datos.pesajes.length > 0) ? (
        <Pressable onPress={() => router.push('/checkin')}>
          <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colores.calorias }}>
            <Text style={[s.texto, { flex: 1 }]}>Tu check-in semanal está listo</Text>
            <Text style={{ color: colores.calorias, fontWeight: '600' }}>Ver</Text>
          </Tarjeta>
        </Pressable>
      ) : null}

      {[0, 1].includes(desdeFecha(hoy()).getDay()) && datos.entradas.length > 0 ? (
        <Pressable onPress={() => router.push('/resumen-semanal')}>
          <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colores.carbos }}>
            <Text style={[s.texto, { flex: 1 }]}>Tu resumen de la semana está listo</Text>
            <Text style={{ color: colores.carbos, fontWeight: '600' }}>Ver</Text>
          </Tarjeta>
        </Pressable>
      ) : null}

      {!datos.ajustes.saludActiva && salud.disponible() ? (
        <Pressable onPress={() => router.push('/salud')}>
          <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colores.acento }}>
            <Text style={[s.texto, { flex: 1 }]}>Conectá Apple Salud para ver tus pasos, sueño, anillos y entrenos del reloj.</Text>
            <Text style={{ color: colores.acento, fontWeight: '600' }}>Conectar</Text>
          </Tarjeta>
        </Pressable>
      ) : null}

      {datos.pausa ? (
        <Pressable onPress={() => router.push('/pausa')}>
          <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colores.grasa }}>
            <Text style={[s.texto, { flex: 1 }]}>Modo pausa: {NOMBRE_PAUSA[datos.pausa.tipo].toLowerCase()}. Tu racha está protegida.</Text>
            <Text style={{ color: colores.grasa, fontWeight: '600' }}>Terminar</Text>
          </Tarjeta>
        </Pressable>
      ) : null}

      <PreguntaCompartir />

      {dosColumnas ? (
        <View style={[s.fila, { alignItems: 'flex-start', gap: 16 }]}>
          {[0, 1].map(col => (
            <View key={col} style={{ flex: 1, gap: 12 }}>
              {visibles
                .filter((_, i) => i % 2 === col)
                .map(p => (
                  <Fragment key={p.clave}>{secciones[p.clave]}</Fragment>
                ))}
            </View>
          ))}
        </View>
      ) : (
        visibles.map(p => <Fragment key={p.clave}>{secciones[p.clave]}</Fragment>)
      )}
      <Pressable onPress={() => router.push('/personalizar-panel')}>
        <Text style={[s.suave, { textAlign: 'center', marginTop: 8 }]}>Personalizar el Panel</Text>
      </Pressable>
    </ScrollView>
  );
}

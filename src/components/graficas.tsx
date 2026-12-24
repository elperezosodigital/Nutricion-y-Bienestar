import { Fragment } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path, Polyline } from 'react-native-svg';

import { colores } from '../lib/theme';

/** Anillo de calorías: arco de 270 grados con el avance del día. */
export function AnilloCalorias({ consumido, meta, verRestante }: { consumido: number; meta: number; verRestante: boolean }) {
  const tam = 150;
  const r = 62;
  const c = tam / 2;
  const total = 2 * Math.PI * r * 0.75;
  const avance = meta > 0 ? Math.min(consumido / meta, 1) : 0;
  const centro = verRestante ? Math.max(meta - consumido, 0) : consumido;
  return (
    <View style={{ width: tam, height: tam, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={tam} height={tam} style={{ position: 'absolute', transform: [{ rotate: '135deg' }] }}>
        <Circle cx={c} cy={c} r={r} stroke={colores.tarjetaAlta} strokeWidth={8} fill="none" strokeDasharray={`${total} ${2 * Math.PI * r}`} strokeLinecap="round" />
        {avance > 0 ? (
          <Circle cx={c} cy={c} r={r} stroke={colores.calorias} strokeWidth={8} fill="none" strokeDasharray={`${total * avance} ${2 * Math.PI * r}`} strokeLinecap="round" />
        ) : null}
      </Svg>
      <Text style={{ color: colores.texto, fontSize: 34, fontWeight: '700' }}>{Math.round(centro)}</Text>
      <Text style={{ color: colores.textoSuave, fontSize: 12 }}>{verRestante ? 'Restantes' : 'Consumidas'}</Text>
    </View>
  );
}

export function BarraMacro({ nombre, valor, meta, color, verRestante }: { nombre: string; valor: number; meta: number; color: string; verRestante: boolean }) {
  const avance = meta > 0 ? Math.min(valor / meta, 1) : 0;
  const mostrado = verRestante ? Math.max(meta - valor, 0) : valor;
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
      <Text style={{ color: colores.textoSuave, fontSize: 12 }}>{nombre}</Text>
      <View style={{ height: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: colores.tarjetaAlta }}>
        <View style={{ height: 4, width: `${avance * 100}%`, borderRadius: 2, backgroundColor: color }} />
      </View>
      <Text style={{ color: colores.texto, fontSize: 13 }}>
        {Math.round(mostrado)} / {Math.round(meta)} g
      </Text>
    </View>
  );
}

/** Línea simple para tendencias (peso, gasto). */
export function MiniLinea({ valores, color, alto = 40, ancho = 140, puntos }: { valores: number[]; color: string; alto?: number; ancho?: number; puntos?: boolean }) {
  if (valores.length < 2) {
    return (
      <View style={{ height: alto, justifyContent: 'center' }}>
        <Text style={{ color: colores.textoSuave, fontSize: 12 }}>Faltan datos</Text>
      </View>
    );
  }
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const rango = max - min || 1;
  const xy = valores.map((v, i) => [(i / (valores.length - 1)) * (ancho - 8) + 4, alto - 4 - ((v - min) / rango) * (alto - 8)]);
  return (
    <Svg width={ancho} height={alto}>
      <Polyline points={xy.map(p => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={2} />
      {puntos ? xy.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={3} fill={colores.tarjeta} stroke={color} strokeWidth={1.5} />) : null}
    </Svg>
  );
}

/** Barras verticales (pasos, calorías por día). */
export function Barras({ valores, etiquetas, color, alto = 160, ancho = 320, resaltar }: { valores: number[]; etiquetas: string[]; color: string; alto?: number; ancho?: number; resaltar?: number }) {
  const max = Math.max(...valores, 1);
  const paso = ancho / Math.max(valores.length, 1);
  return (
    <View>
      <Svg width={ancho} height={alto}>
        {valores.map((v, i) => {
          const h = (v / max) * (alto - 8);
          const x = i * paso + paso * 0.15;
          const w = paso * 0.7;
          return <Path key={i} d={`M${x} ${alto}V${alto - h}H${x + w}V${alto}Z`} fill={color} opacity={resaltar === undefined || resaltar === i ? 1 : 0.35} />;
        })}
      </Svg>
      <View style={{ flexDirection: 'row', width: ancho }}>
        {etiquetas.map((e, i) => (
          <Text key={i} style={{ width: paso, textAlign: 'center', color: resaltar === i ? colores.texto : colores.textoSuave, fontWeight: resaltar === i ? '700' : '400', fontSize: 11 }}>{e}</Text>
        ))}
      </View>
    </View>
  );
}

/** Barras apiladas (fases del sueño, etc.). Cada valor es una lista de partes en el orden de `colores`. */
export function BarrasApiladas({ partes, etiquetas, colores: tonos, alto = 160, ancho = 320 }: { partes: number[][]; etiquetas: string[]; colores: string[]; alto?: number; ancho?: number }) {
  const max = Math.max(...partes.map(p => p.reduce((a, b) => a + b, 0)), 1);
  const paso = ancho / Math.max(partes.length, 1);
  return (
    <View>
      <Svg width={ancho} height={alto}>
        {partes.map((p, i) => {
          const x = i * paso + paso * 0.15;
          const w = paso * 0.7;
          let y = alto;
          return p.map((v, j) => {
            const h = (v / max) * (alto - 8);
            y -= h;
            return <Path key={`${i}-${j}`} d={`M${x} ${y + h}V${y}H${x + w}V${y + h}Z`} fill={tonos[j]} />;
          });
        })}
      </Svg>
      <View style={{ flexDirection: 'row', width: ancho }}>
        {etiquetas.map((e, i) => (
          <Text key={i} style={{ width: paso, textAlign: 'center', color: colores.textoSuave, fontSize: 11 }}>{e}</Text>
        ))}
      </View>
    </View>
  );
}

/**
 * Tres anillos concéntricos (moverse, ejercicio, de pie). Si pasás la meta,
 * la segunda vuelta se dibuja encima con un tono más claro.
 */
export function Anillos({ avances, tam = 120, grosor }: { avances: [number, number, number]; tam?: number; grosor?: number }) {
  const g = grosor ?? Math.max(6, Math.round(tam / 9));
  const c = tam / 2;
  const tonos = [colores.mover, colores.ejercicioAnillo, colores.dePie];
  return (
    <Svg width={tam} height={tam} style={{ transform: [{ rotate: '-90deg' }] }}>
      {avances.map((a, i) => {
        const r = c - g / 2 - i * (g + 2);
        if (r <= 0) return null;
        const vuelta = 2 * Math.PI * r;
        const v = Number.isFinite(a) ? Math.max(0, a) : 0;
        const primera = Math.min(v, 1);
        const extra = Math.min(Math.max(v - 1, 0), 1);
        return (
          <Fragment key={i}>
            <Circle cx={c} cy={c} r={r} stroke={tonos[i]} strokeOpacity={0.22} strokeWidth={g} fill="none" />
            {primera > 0 ? <Circle cx={c} cy={c} r={r} stroke={tonos[i]} strokeWidth={g} fill="none" strokeLinecap="round" strokeDasharray={`${vuelta * primera} ${vuelta}`} /> : null}
            {extra > 0 ? <Circle cx={c} cy={c} r={r} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={g} fill="none" strokeLinecap="round" strokeDasharray={`${vuelta * extra} ${vuelta}`} /> : null}
          </Fragment>
        );
      })}
    </Svg>
  );
}

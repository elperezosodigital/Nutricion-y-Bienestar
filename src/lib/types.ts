export type Sexo = 'hombre' | 'mujer';
export type Actividad = 'sedentaria' | 'ligera' | 'moderada' | 'alta';
export type Objetivo = 'bajar' | 'mantener' | 'subir';
export type Dieta = 'balanceada' | 'bajaGrasa' | 'bajaCarbos' | 'keto';
export type NivelProteina = 'baja' | 'moderada' | 'alta' | 'extraAlta';

export interface Perfil {
  nombre: string;
  sexo: Sexo;
  edad: number;
  alturaCm: number;
  actividad: Actividad;
  objetivo: Objetivo;
  /** Ritmo de cambio de peso, en % del peso corporal por semana. */
  ritmoPct: number;
  pesoMetaKg: number | null;
  dieta: Dieta;
  proteina: NivelProteina;
}

/** Valores por 100 g. */
export interface Alimento {
  id: string;
  nombre: string;
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
  porcion: { nombre: string; gramos: number };
  propio?: boolean;
  /** Micronutrientes por 100 g, si se conocen. Sodio en mg. */
  fibra?: number;
  azucar?: number;
  sodio?: number;
  /** Código de barras, si vino de un escaneo. */
  codigo?: string;
  /** Lo creó la pareja (se sincroniza desde la nube; no se edita aquí). */
  dePareja?: boolean;
  /** Para recetas: ingredientes y gramos. */
  ingredientes?: { nombre: string; gramos: number }[];
}

export interface Entrada {
  id: string;
  fecha: string; // AAAA-MM-DD
  hora: number; // 0-23
  nombre: string;
  gramos: number | null;
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
  fibra?: number;
  azucar?: number;
  sodio?: number;
  /** Id de la muestra de Salud cuando vino del Apple Watch (para no duplicarla). */
  origenId?: string;
  /** Gramos de alcohol (7 kcal/g), si es una bebida con alcohol. */
  alcoholG?: number;
}

/** Medidas corporales en cm y fotos de progreso de un día. */
export interface Medida {
  fecha: string; // AAAA-MM-DD
  cintura?: number;
  cadera?: number;
  pecho?: number;
  brazo?: number;
  muslo?: number;
  cuello?: number;
  /** Fotos guardadas dentro de la app (file://…). */
  fotos?: string[];
}

/** Revisión semanal: el gasto y la meta que quedaron desde ese día. */
export interface Checkin {
  fecha: string; // AAAA-MM-DD
  gasto: number;
  gastoPorDatos: boolean;
  meta: Macros;
  pesoTendenciaKg: number | null;
  /** Promedio de calorías de los 7 días anteriores con registros. */
  promedioKcal: number | null;
  diasRegistrados: number;
}

export interface Pesaje {
  fecha: string; // AAAA-MM-DD
  kg: number;
  /** % de grasa corporal, si la báscula lo da. */
  grasaPct?: number | null;
  /** 'salud' cuando vino de Apple Salud (por ejemplo, la báscula Wyze). */
  origen?: 'manual' | 'salud';
}

export interface Sueno {
  /** Minutos dormido en total y por fase. */
  total: number;
  profundo: number;
  rem: number;
  ligero: number;
  despierto: number;
  enCama: number;
  /** Hora en que se durmió y en que se despertó (ISO), y veces que se despertó. */
  inicio?: string | null;
  fin?: string | null;
  despertares?: number;
}

export interface Entrenamiento {
  tipo: string;
  minutos: number;
  kcal: number | null;
  inicio: string; // ISO
}

/** Datos de un día leídos de Apple Salud. */
export interface DiaSalud {
  pasos: number | null;
  kcalActivas: number | null;
  kcalReposo: number | null;
  sueno: Sueno | null;
  entrenamientos: Entrenamiento[];
}

export interface Macros {
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
}

// ── Ejercicio y gym ──────────────────────────────────────────

export type GrupoMuscular = 'pecho' | 'espalda' | 'hombros' | 'biceps' | 'triceps' | 'piernas' | 'gluteos' | 'abdomen' | 'cardio' | 'cuerpo';
export type Equipo = 'barra' | 'mancuernas' | 'maquina' | 'polea' | 'pesoCorporal' | 'kettlebell' | 'banda' | 'cardio';

export interface Ejercicio {
  id: string;
  nombre: string;
  grupo: GrupoMuscular;
  equipo: Equipo;
  propio?: boolean;
}

/** Un ejercicio dentro de una rutina, con lo que se planea hacer. */
export interface EjercicioRutina {
  ejercicioId: string;
  series: number;
  repsMin: number;
  repsMax: number;
  /** Descanso entre series, en segundos. */
  descansoSeg: number;
  /** Letra de superserie: los ejercicios con la misma letra se alternan sin descanso. */
  superserie?: string;
}

export interface Rutina {
  id: string;
  nombre: string;
  ejercicios: EjercicioRutina[];
  nota?: string;
  /** Bloque de 4 semanas: 3 que progresan y 1 suave. Fecha (lunes) en que empezó. */
  bloqueInicio?: string | null;
}

export type TipoSerie = 'normal' | 'calentamiento' | 'fallo' | 'descendente';

export interface SerieHecha {
  kg: number;
  reps: number;
  hecha: boolean;
  /** Normal si falta. Las de calentamiento no cuentan para volumen ni récords. */
  tipo?: TipoSerie;
}

export interface EjercicioSesion {
  ejercicioId: string;
  descansoSeg: number;
  series: SerieHecha[];
  /** Por qué se sugirió ese peso y esas repeticiones. */
  sugerencia?: string;
  /** Letra de superserie copiada de la rutina. */
  superserie?: string;
}

/** Un entrenamiento de gym anotado en la app. */
export interface Sesion {
  id: string;
  fecha: string; // AAAA-MM-DD
  inicio: string; // ISO
  fin: string | null; // ISO; null mientras está en curso
  nombre: string;
  rutinaId: string | null;
  ejercicios: EjercicioSesion[];
  nota?: string;
  /** Dónde se entrenó (nombre del perfil de gym), si se eligió. */
  lugar?: string;
  /** Hora (ms) en que termina el descanso en curso. */
  finDescanso?: number | null;
}

/** Entrenamiento copiado de la app Fitness / Apple Watch (vía Apple Salud). */
export interface EntrenoReloj {
  id: string; // uuid de Salud
  fecha: string; // AAAA-MM-DD
  tipo: string;
  inicio: string; // ISO
  fin: string; // ISO
  minutos: number;
  kcal: number | null;
  distanciaKm: number | null;
  fcPromedio: number | null;
  fcMaxima: number | null;
  /** App o reloj que lo registró. */
  fuente: string;
  /** true cuando lo guardó esta misma app al terminar una sesión de gym. */
  deNutriDuo?: boolean;
  /** Series marcadas en el reloj (entreno empezado desde NutriDúo en el Apple Watch). */
  series?: number | null;
  /** Desnivel positivo en metros. */
  desnivelM?: number | null;
  /** Potencia promedio al correr, W. */
  potencia?: number | null;
  /** true si se empezó desde NutriDúo en el reloj. */
  desdeReloj?: boolean;
}

/** Anillos y métricas diarias de la app Fitness (vía Apple Salud). */
export interface DiaFitness {
  /** Anillo Moverse: calorías activas del día y su meta. */
  mover: number | null;
  moverMeta: number | null;
  /** Anillo Ejercicio: minutos y meta. */
  ejercicio: number | null;
  ejercicioMeta: number | null;
  /** Anillo De pie: horas con al menos un minuto de pie, y meta. */
  dePie: number | null;
  dePieMeta: number | null;
  pasos: number | null;
  /** Distancia caminando y corriendo, en km. */
  distanciaKm: number | null;
  /** Velocidad al caminar, km/h. */
  velocidadKmh: number | null;
  vo2max: number | null;
  fcReposo: number | null;
  /** Variabilidad del pulso (SDNN), ms. */
  hrv: number | null;
  /** Oxígeno en sangre promedio, %. */
  spo2: number | null;
  /** Respiraciones por minuto (mientras dormís). */
  respiracion: number | null;
  /** Temperatura de la muñeca al dormir, °C. */
  tempMuneca: number | null;
}

/** Un lugar donde se entrena y el equipo que tiene (mi gym, hotel, casa). */
export interface PerfilGym {
  id: string;
  nombre: string;
  /** Tipos de equipo que hay. */
  equipos: Equipo[];
  /** Ids de ejercicios de máquina o polea que NO están en este lugar. */
  sinMaquinas: string[];
  viaje?: boolean;
  /** Unidad de los discos y pesos de este lugar. */
  unidad?: 'kg' | 'lb';
  /** Peso de la barra y discos disponibles (en la unidad del lugar; un disco por lado). */
  barra?: number;
  discos?: number[];
  /** Salto mínimo real de peso por tipo de equipo (en la unidad del lugar). */
  saltos?: Partial<Record<Equipo, number>>;
}

// ── Comida: favoritos, agua, ayuno, plan semanal ─────────────

/** Una comida guardada con su porción, para registrarla con un toque. */
export interface Favorito {
  id: string;
  nombre: string;
  gramos: number | null;
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
}

export interface Ayuno {
  /** Inicio del ayuno en curso (ISO), o null si no hay. */
  inicio: string | null;
  metaHoras: number;
  historial: { inicio: string; fin: string }[];
}

export type MomentoComida = 'desayuno' | 'almuerzo' | 'cena';

/** Una comida planeada: qué y cuántos gramos para cada uno. */
export interface ComidaPlan {
  alimentoId: string;
  nombre: string;
  gramosMios: number;
  gramosPareja: number;
}

export interface PlanSemanal {
  /** Lunes de la semana (AAAA-MM-DD). */
  semana: string;
  /** Clave `AAAA-MM-DD|momento`. */
  comidas: Record<string, ComidaPlan>;
  /** Cosas marcadas en la lista de compras. */
  comprado: string[];
  /** Porcentaje de la porción de la pareja respecto de la mía (100 = igual). */
  proporcionPareja: number;
  /** Id en la nube de quien armó el plan (para saber de quién es cada porción). */
  autor?: string;
}

// ── Recuperación ─────────────────────────────────────────────

export type TipoPausa = 'enfermo' | 'lesion' | 'viaje' | 'descanso';

export interface Pausa {
  tipo: TipoPausa;
  desde: string;
  hasta: string | null;
}

/** Ciclo menstrual: lo registrado en un día. */
export type Flujo = 'manchado' | 'ligero' | 'medio' | 'abundante';
export interface DiaCiclo {
  flujo: Flujo | null;
  sintomas: string[];
  nota?: string;
  /** Vino de Apple Salud. */
  deSalud?: boolean;
}
export interface AjustesCiclo {
  activo: boolean;
  /** Valores para predecir mientras no haya historial. */
  duracionCiclo: number;
  duracionRegla: number;
}

// Worker de NutriDúo: recibe una foto (base64) o una descripción de una comida
// y devuelve los alimentos con sus gramos y macros estimados por Claude.
// La clave de Anthropic vive como secreto del Worker (ANTHROPIC_API_KEY), nunca en la app.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

interface Env {
  ANTHROPIC_API_KEY: string;
  /** Clave compartida que la app manda en el encabezado x-nutriduo-clave. */
  CLAVE_APP: string;
  /** Clave que usa solo el server de la casa para bajar las copias. */
  CLAVE_SERVER?: string;
  /** Copias de seguridad que esperan a que el server de la casa las baje. */
  RESPALDOS?: KVNamespace;
}

const Estimacion = z.object({
  alimentos: z.array(
    z.object({
      nombre: z.string(),
      gramos: z.number(),
      kcal: z.number(),
      proteina: z.number(),
      grasa: z.number(),
      carbos: z.number(),
    }),
  ),
  nota: z.string(),
});

const INSTRUCCIONES = `Sos el asistente de una app de nutrición en español de Costa Rica.
Te dan una foto o una descripción de una comida. Identificá cada alimento por separado,
estimá su peso en gramos y sus kilocalorías, proteína, grasa y carbohidratos en gramos.
Usá nombres comunes en Costa Rica (gallo pinto, casado, tortilla, natilla, etc.).
Si algo no se ve claro, hacé tu mejor estimación y explicalo en una frase corta en "nota".
Si no hay comida en la foto o el texto, devolvé la lista vacía y explicalo en "nota".`;

const Consejos = z.object({
  resumen: z.string(),
  consejos: z.array(
    z.object({
      area: z.enum(['comida', 'entreno', 'descanso', 'cuerpo']),
      titulo: z.string(),
      detalle: z.string(),
    }),
  ),
});

const INSTRUCCIONES_ENTRENADOR = `Sos el entrenador y nutricionista de una app de nutrición y gym en español de Costa Rica (tuteo con "vos").
Te dan en JSON los números de la última semana de una persona: comida contra su meta, peso de tendencia, sueño,
pasos, anillos del Apple Watch, recuperación (0-100) y cada serie que levantó en el gym.
Escribí "resumen": dos frases sobre cómo le fue en la semana, empezando por lo bueno.
Escribí entre 3 y 5 "consejos" concretos y accionables para la semana que viene, cada uno con un número cuando se pueda
(por ejemplo "subí 2,5 kg en press de banca", "sumá 25 g de proteína en el desayuno", "dormí 30 min más").
Si la recuperación de hoy es baja, uno de los consejos es bajar la intensidad hoy.
Basate solo en los datos; si faltan datos de algo, no inventes y sugerí registrarlo.
No des consejos médicos ni hables de medicamentos o suplementos. Frases cortas y simples.`;

const Etiqueta = z.object({
  nombre: z.string(),
  porcionNombre: z.string(),
  porcionGramos: z.number(),
  kcal: z.number(),
  proteina: z.number(),
  grasa: z.number(),
  carbos: z.number(),
  fibra: z.number().nullable(),
  azucar: z.number().nullable(),
  sodioMg: z.number().nullable(),
  nota: z.string(),
});

const INSTRUCCIONES_ETIQUETA = `Te dan una o dos fotos de un producto de supermercado (el frente y/o la tabla nutricional), muchas veces de Costa Rica.
Leé la tabla nutricional y devolvé los valores POR PORCIÓN tal como dice la etiqueta: tamaño de porción en gramos (o ml como gramos),
kcal, proteína, grasa total, carbohidratos totales, fibra, azúcares y sodio en mg. "nombre" es la marca y el producto como lo diría una persona.
Si la tabla solo trae valores por 100 g, usá 100 g como porción. Si un dato no se lee, poné null (o 0 en los obligatorios) y explicalo en "nota".
No inventes valores que no estén en la foto.`;

const Receta = z.object({
  nombre: z.string(),
  porciones: z.number(),
  ingredientes: z.array(
    z.object({ nombre: z.string(), gramos: z.number(), kcal: z.number(), proteina: z.number(), grasa: z.number(), carbos: z.number() }),
  ),
  nota: z.string(),
});

const INSTRUCCIONES_RECETA = `Te dan el texto de una página de recetas, o la foto de una receta (de un libro o escrita a mano).
Sacá el nombre de la receta, cuántas porciones rinde y cada ingrediente con su cantidad convertida a gramos
(una taza de arroz crudo ≈ 185 g, una cucharada de aceite ≈ 14 g, un huevo ≈ 50 g, etc.) y sus kcal y macros para esa cantidad.
Usá nombres en español de Costa Rica. Si algo es "al gusto" (sal, especias), dejalo fuera. Si no es una receta, devolvé la lista vacía y explicalo en "nota".`;

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
type TipoImagen = (typeof TIPOS_IMAGEN)[number];

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const ruta0 = new URL(req.url).pathname;
    if (ruta0.startsWith('/respaldos')) return respaldos(req, env, ruta0);
    if (req.method !== 'POST') return json({ error: 'Usá POST' }, 405);
    if (!env.CLAVE_APP || req.headers.get('x-nutriduo-clave') !== env.CLAVE_APP) return json({ error: 'No autorizado' }, 401);

    const ruta = new URL(req.url).pathname;
    if (ruta === '/entrenador') return entrenador(req, env);
    if (ruta === '/etiqueta') return etiqueta(req, env);
    if (ruta === '/receta') return receta(req, env);

    let entrada: { texto?: string; imagen?: string; tipo?: string };
    try {
      entrada = await req.json();
    } catch {
      return json({ error: 'JSON inválido' }, 400);
    }
    const texto = entrada.texto?.trim().slice(0, 2000);
    if (!texto && !entrada.imagen) return json({ error: 'Mandá una foto o una descripción' }, 400);
    if (entrada.imagen && entrada.imagen.length > 7_000_000) return json({ error: 'La foto es muy grande' }, 413);
    const tipo: TipoImagen = TIPOS_IMAGEN.includes(entrada.tipo as TipoImagen) ? (entrada.tipo as TipoImagen) : 'image/jpeg';

    const contenido: Anthropic.Beta.BetaContentBlockParam[] = [];
    if (entrada.imagen) contenido.push({ type: 'image', source: { type: 'base64', media_type: tipo, data: entrada.imagen } });
    contenido.push({ type: 'text', text: texto ? `Comida: ${texto}` : 'Estimá los alimentos de esta foto.' });

    const cliente = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    try {
      const r = await cliente.beta.messages.parse({
        model: 'claude-opus-5-5',
        max_tokens: 4000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: INSTRUCCIONES,
        output_config: { effort: 'low', format: betaZodOutputFormat(Estimacion) },
        messages: [{ role: 'user', content: contenido }],
      });
      if (r.stop_reason === 'refusal') return json({ error: 'No se pudo analizar esa comida. Probá describiéndola con palabras.' }, 422);
      if (!r.parsed_output) return json({ error: 'La respuesta no vino completa. Probá de nuevo.' }, 502);
      return json(r.parsed_output);
    } catch (e) {
      const mensaje = e instanceof Anthropic.APIError ? `Error ${e.status}` : 'Error inesperado';
      return json({ error: mensaje }, 502);
    }
  },
};

async function entrenador(req: Request, env: Env): Promise<Response> {
  const cuerpo = await req.text();
  if (cuerpo.length > 60_000) return json({ error: 'Demasiados datos' }, 413);
  try {
    JSON.parse(cuerpo);
  } catch {
    return json({ error: 'JSON inválido' }, 400);
  }
  const cliente = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  try {
    const r = await cliente.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 6000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: INSTRUCCIONES_ENTRENADOR,
      output_config: { effort: 'medium', format: betaZodOutputFormat(Consejos) },
      messages: [{ role: 'user', content: `Datos de la semana:\n${cuerpo}` }],
    });
    if (r.stop_reason === 'refusal') return json({ error: 'No se pudieron generar consejos esta vez.' }, 422);
    if (!r.parsed_output) return json({ error: 'La respuesta no vino completa. Probá de nuevo.' }, 502);
    return json(r.parsed_output);
  } catch (e) {
    const mensaje = e instanceof Anthropic.APIError ? `Error ${e.status}` : 'Error inesperado';
    return json({ error: mensaje }, 502);
  }
}

type Imagen = { imagen: string; tipo?: string };

const bloqueImagen = (x: Imagen): Anthropic.Beta.BetaContentBlockParam => ({
  type: 'image',
  source: { type: 'base64', media_type: TIPOS_IMAGEN.includes(x.tipo as TipoImagen) ? (x.tipo as TipoImagen) : 'image/jpeg', data: x.imagen },
});

async function analizar<T extends z.ZodTypeAny>(env: Env, esquema: T, sistema: string, contenido: Anthropic.Beta.BetaContentBlockParam[]) {
  const cliente = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  try {
    const r = await cliente.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 6000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: sistema,
      output_config: { effort: 'low', format: betaZodOutputFormat(esquema) },
      messages: [{ role: 'user', content: contenido }],
    });
    if (r.stop_reason === 'refusal') return json({ error: 'No se pudo analizar esta vez.' }, 422);
    if (!r.parsed_output) return json({ error: 'La respuesta no vino completa. Probá de nuevo.' }, 502);
    return json(r.parsed_output);
  } catch (e) {
    return json({ error: e instanceof Anthropic.APIError ? `Error ${e.status}` : 'Error inesperado' }, 502);
  }
}

async function etiqueta(req: Request, env: Env): Promise<Response> {
  let entrada: { imagenes?: Imagen[] };
  try {
    entrada = await req.json();
  } catch {
    return json({ error: 'JSON inválido' }, 400);
  }
  const imagenes = (entrada.imagenes ?? []).filter(x => x?.imagen).slice(0, 2);
  if (!imagenes.length) return json({ error: 'Mandá una foto de la etiqueta' }, 400);
  if (imagenes.some(x => x.imagen.length > 7_000_000)) return json({ error: 'La foto es muy grande' }, 413);
  return analizar(env, Etiqueta, INSTRUCCIONES_ETIQUETA, [...imagenes.map(bloqueImagen), { type: 'text', text: 'Leé esta etiqueta.' }]);
}

/** Saca el texto legible de una página: quita scripts, estilos y etiquetas, y prefiere los datos de receta (JSON-LD). */
function textoDePagina(html: string): string {
  const ld = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).join('\n');
  const limpio = html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
  return `${ld.slice(0, 20_000)}\n${limpio.slice(0, 30_000)}`;
}

async function receta(req: Request, env: Env): Promise<Response> {
  let entrada: { url?: string } & Partial<Imagen>;
  try {
    entrada = await req.json();
  } catch {
    return json({ error: 'JSON inválido' }, 400);
  }
  if (entrada.imagen) {
    if (entrada.imagen.length > 7_000_000) return json({ error: 'La foto es muy grande' }, 413);
    return analizar(env, Receta, INSTRUCCIONES_RECETA, [bloqueImagen(entrada as Imagen), { type: 'text', text: 'Sacá la receta de esta foto.' }]);
  }
  let url: URL;
  try {
    url = new URL(entrada.url ?? '');
  } catch {
    return json({ error: 'Mandá un enlace o una foto' }, 400);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return json({ error: 'Enlace no válido' }, 400);
  let html: string;
  try {
    const r = await fetch(url.toString(), { headers: { 'user-agent': 'Mozilla/5.0 (NutriDuo recetas)' }, redirect: 'follow' });
    if (!r.ok) return json({ error: `La página respondió ${r.status}` }, 502);
    html = (await r.text()).slice(0, 2_000_000);
  } catch {
    return json({ error: 'No se pudo abrir el enlace' }, 502);
  }
  return analizar(env, Receta, INSTRUCCIONES_RECETA, [{ type: 'text', text: `Página: ${url.hostname}\n\n${textoDePagina(html)}` }]);
}

// ── Copias de seguridad para el server de la casa ──
// El teléfono sube su copia del día (POST /respaldos con la clave de la app).
// El server de la casa la baja (GET con su propia clave) y la borra de acá.
// Así el server no necesita estar abierto a internet: solo sale a buscarlas.
const MAX_RESPALDO = 20 * 1024 * 1024;
const ID_VALIDO = /^[a-z0-9-]{8,64}$/;
const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;

async function respaldos(req: Request, env: Env, ruta: string): Promise<Response> {
  if (!env.RESPALDOS) return json({ error: 'Las copias en el server no están activadas' }, 503);
  const url = new URL(req.url);

  if (req.method === 'POST' && ruta === '/respaldos') {
    if (!env.CLAVE_APP || req.headers.get('x-nutriduo-clave') !== env.CLAVE_APP) return json({ error: 'No autorizado' }, 401);
    const id = req.headers.get('x-nutriduo-persona') ?? '';
    const fecha = req.headers.get('x-nutriduo-fecha') ?? '';
    if (!ID_VALIDO.test(id) || !FECHA_VALIDA.test(fecha)) return json({ error: 'Faltan datos de la copia' }, 400);
    const largo = Number(req.headers.get('content-length') ?? 0);
    if (largo > MAX_RESPALDO) return json({ error: 'La copia es muy grande' }, 413);
    const cuerpo = await req.text();
    if (cuerpo.length > MAX_RESPALDO) return json({ error: 'La copia es muy grande' }, 413);
    try {
      const r = JSON.parse(cuerpo) as { app?: string };
      if (r.app !== 'nutriduo') throw new Error();
    } catch {
      return json({ error: 'No es una copia de NutriDúo' }, 400);
    }
    // Una por persona y por día; si nadie la baja, se borra sola a los 30 días.
    await env.RESPALDOS.put(`${id}/${fecha}`, cuerpo, { expirationTtl: 30 * 24 * 3600 });
    return json({ ok: true });
  }

  // Desde acá, solo el server de la casa.
  if (!env.CLAVE_SERVER || req.headers.get('x-nutriduo-server') !== env.CLAVE_SERVER) return json({ error: 'No autorizado' }, 401);

  if (req.method === 'GET' && ruta === '/respaldos') {
    const lista = await env.RESPALDOS.list();
    return json({ copias: lista.keys.map(k => k.name) });
  }
  const clave = url.searchParams.get('k') ?? '';
  const [id, fecha] = clave.split('/');
  if (!ID_VALIDO.test(id ?? '') || !FECHA_VALIDA.test(fecha ?? '')) return json({ error: 'Copia inválida' }, 400);
  if (req.method === 'GET' && ruta === '/respaldos/copia') {
    const cuerpo = await env.RESPALDOS.get(clave);
    if (cuerpo === null) return json({ error: 'No existe' }, 404);
    return new Response(cuerpo, { headers: { 'content-type': 'application/json; charset=utf-8' } });
  }
  if (req.method === 'DELETE' && ruta === '/respaldos/copia') {
    await env.RESPALDOS.delete(clave);
    return json({ ok: true });
  }
  return json({ error: 'Ruta desconocida' }, 404);
}

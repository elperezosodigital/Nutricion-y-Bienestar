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

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
type TipoImagen = (typeof TIPOS_IMAGEN)[number];

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method !== 'POST') return json({ error: 'Usá POST' }, 405);
    if (!env.CLAVE_APP || req.headers.get('x-nutriduo-clave') !== env.CLAVE_APP) return json({ error: 'No autorizado' }, 401);

    if (new URL(req.url).pathname === '/entrenador') return entrenador(req, env);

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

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

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
type TipoImagen = (typeof TIPOS_IMAGEN)[number];

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method !== 'POST') return json({ error: 'Usá POST' }, 405);
    if (!env.CLAVE_APP || req.headers.get('x-nutriduo-clave') !== env.CLAVE_APP) return json({ error: 'No autorizado' }, 401);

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

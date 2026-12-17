# NutriDúo

App de nutrición y peso para iPhone (y luego iPad, Mac y Apple Watch), en español, para Hernán y su esposa. Sigue la misma organización que la app que ya usan: Panel, Registro, + (agregar), Estrategia y Más.

Plan completo: ver el documento del proyecto "Análisis de la app del video y plan de app propia".

## Qué hay en la fase 1

- **Panel**: anillo de calorías (consumidas o restantes), barras de proteína, grasa y carbohidratos, gasto energético, tendencia de peso, calorías de la semana y hábitos.
- **Registro**: semana con macros restantes y línea de tiempo por horas; mantener presionado un alimento lo borra.
- **+ Agregar**: buscar en alimentos comunes de Costa Rica, agregar rápido por macros, biblioteca de alimentos propios, "Tu plato" y registrar.
- **Estrategia**: check-in, programa de 7 días, meta y ritmo; asistente para editar meta, dieta y proteína.
- **Más**: perfil (sexo, edad, altura, actividad), peso en báscula, borrar datos.

Por ahora los datos quedan guardados en el teléfono. Apple Salud (Fitness, sueño, báscula Wyze) y la nube llegan en la fase 2.

## Cálculos

- Peso tendencia: promedio móvil exponencial de los pesajes.
- Gasto inicial: Mifflin-St Jeor × nivel de actividad.
- Gasto con datos (7 días de comidas y 2 pesajes en las últimas 4 semanas): calorías promedio − cambio del peso tendencia × 7700 kcal/kg ÷ días.
- Meta: gasto ∓ ritmo semanal elegido; proteína por kilo según el nivel; grasa según la dieta; el resto en carbohidratos.

Los valores de los alimentos base son aproximados (tablas de referencia generales). No es consejo médico.

## Desarrollo

```bash
npm install
npx expo start        # abrir en Expo Go para probar
npm run typecheck
```

Para instalarla en los iPhones sin Expo Go hace falta la cuenta de desarrollador de Apple y compilar con EAS (`eas build --platform ios`), luego TestFlight.

## Fase 2: Apple Salud, escáner, recetas e IA

- **Apple Salud** (Más › Apple Salud): lee pasos, calorías activas y en reposo, entrenamientos de la app Fitness, sueño del Apple Watch y pesajes con % de grasa. Puede guardar en Salud las comidas registradas.
- **Báscula Wyze**: en la app de Wyze, Báscula › Ajustes › Apple Salud, activar peso y % de grasa. NutriDúo los toma de Salud sin escribirlos a mano (un pesaje manual del mismo día tiene prioridad).
- **Escanear**: en Agregar › Escanear, lee el código de barras y busca el producto en Open Food Facts.
- **Recetas**: en Agregar › Biblioteca, lo que está en el plato se guarda como receta con porciones.
- **IA**: en Agregar › IA, una foto o una descripción de la comida se convierte en alimentos con gramos y macros.

Salud y la cámara no funcionan en Expo Go: hace falta un *dev build* (`npx expo run:ios` en una Mac con Xcode, o EAS Build).

### Publicar el servicio de IA (una vez)

La clave de Anthropic nunca va dentro de la app; vive en un Cloudflare Worker (carpeta `worker/`).

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY   # clave de console.anthropic.com
npx wrangler secret put CLAVE_APP           # cualquier texto largo inventado
npx wrangler deploy
```

Después copiar `.env.example` a `.env`, poner la dirección que dio `wrangler deploy` y la misma `CLAVE_APP`, y volver a compilar la app.

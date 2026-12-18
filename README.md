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

## Fase 3: check-in semanal

En Estrategia se elige el día del check-in. Ese día la app muestra la semana, el gasto calculado con lo que comiste y tu peso tendencia, y la meta nueva; la meta solo cambia al aplicar el check-in. También hay historial de metas, gráfico de gasto (1S a Todo) y una lista de días para marcar los incompletos, que no cuentan para el gasto.

## Fase 4: medidas, nutrientes y exportar

Medidas corporales con fotos de progreso (se guardan solo en el teléfono), nutrientes del día (fibra, azúcar y sodio de productos escaneados), nota por día, Panel personalizable y exportación de todo a CSV.

## Fase 5: iPad, Mac y Apple Watch

- **iPad**: el contenido se centra y el Panel pasa a dos columnas en horizontal. El iPad puede girar; el iPhone se queda vertical.
- **Mac**: en Macs con chip Apple la app de iPad corre tal cual ("Diseñada para iPad"); se activa en App Store Connect al publicar.
- **Apple Watch** (`targets/reloj`, SwiftUI): calorías restantes, macros, pasos y calorías activas del día, y "Agregar rápido" de calorías y proteína. Lo que se agrega en el reloj se guarda en Apple Salud y el iPhone lo importa al Registro. Para que el reloj cuente también lo registrado en el iPhone, activar Más › Apple Salud › Guardar comidas en Salud. La meta del reloj se ajusta a mano en su última pantalla.

El reloj se genera con `npx expo prebuild` (plugin `@bacons/apple-targets`) y se compila desde Xcode. Antes hay que poner el Team ID de Apple en `app.json` › `expo.ios.appleTeamId`.

## Progreso y comparación en pareja

- **Progreso** (Panel › Análisis › Progreso, o Más › Progreso): compara este periodo contra el anterior (1 semana a 1 año) en días registrados, calorías, proteína, peso, pasos, calorías activas y sueño, con gráficas de peso y calorías.
- **Cuenta y pareja** (Más): entrar con el correo y un código de 6 dígitos (sin contraseña). Cada uno ve su código de pareja; uno escribe el del otro y quedan unidos.
- **Comparar con mi pareja** (Más): los dos lado a lado. Solo se sube a la nube un resumen por día (calorías, macros, peso tendencia, pasos, sueño y calorías activas); los alimentos y fotos quedan en el teléfono.

### Configurar la nube (una vez)

1. Crear un proyecto gratis en [supabase.com](https://supabase.com).
2. En SQL Editor, pegar y ejecutar `supabase/esquema.sql`.
3. En Authentication › Email Templates › Magic Link, poner el código en el correo: `Tu código de NutriDúo es {{ .Token }}`.
4. En `.env` poner `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_KEY` (la clave pública *publishable/anon*, nunca la *secret/service_role*).

## Ejercicio y gym

- **Ejercicio** (Panel › Ejercicio, o Más › Ejercicio y gym): resumen de los últimos 7 días (gym + Apple Watch), rutinas e historial.
- **Rutinas**: ejercicios con series, rango de repeticiones y descanso. Al empezar, cada serie se llena con lo que levantaste la vez anterior.
- **Entrenar**: kg y repeticiones por serie, ✓ para marcarla y cronómetro de descanso con vibración. Al terminar avisa si hiciste un récord (1RM estimado, fórmula de Epley).
- **Ejercicios y récords**: biblioteca de unos 80 ejercicios en español por grupo muscular, ejercicios propios, y por ejercicio su 1RM, peso máximo, volumen y gráficas.
- **Apple Watch / Fitness**: con Apple Salud activo, la app copia los entrenamientos (tipo, minutos, calorías activas, distancia y pulso promedio y máximo) y los guarda en el teléfono: la primera vez los últimos 180 días y después los nuevos. Si un entreno del reloj coincide en horario con una sesión de gym, se muestran juntos.
- Opcional (Más › Apple Salud): guardar cada sesión de gym en Salud como entrenamiento de pesas.

## Actividad como en Fitness (y un poco más)

- **Anillos** Moverse, Ejercicio y De pie con sus metas del Apple Watch, pasos, distancia y racha (Panel › Anillos de actividad, o Más › Actividad).
- **Tendencias**: promedio de 90 días contra el año para 12 métricas (anillos, pasos, distancia, velocidad al caminar, VO₂ máx., pulso en reposo, variabilidad, oxígeno, respiración, temperatura de la muñeca).
- **Corazón y recuperación**: puntaje diario 0-100 con el sueño de anoche y la variabilidad y el pulso en reposo comparados con tus últimos 60 días.
- **Medallas** propias de actividad, gym, nutrición y cuerpo.
- La primera vez se leen 370 días de Salud para las tendencias; después, los últimos 14.
- **Pareja**: además de la tabla, los anillos de hoy de los dos, el reto semanal (cerrar Moverse juntos cada día), la racha en pareja y quién va ganando. Para la nube nueva hay que volver a ejecutar `supabase/esquema.sql` (agrega columnas sin borrar datos).

## Entrenar desde el Apple Watch (pensado para el Ultra 2)

- En el reloj, primera página **Entrenar**: pesas, funcional, HIIT, correr, caminar, montaña, bici, piscina, aguas abiertas, remo, elíptica, escaladora y yoga.
- Usa los sensores en vivo con `HKWorkoutSession`: pulso, calorías activas, distancia, ritmo; GPS y altímetro afuera (altitud, desnivel y ruta); potencia, zancada, oscilación y contacto al correr; largos y brazadas al nadar (con bloqueo de agua).
- **Zonas de pulso** según la edad y vibración si pasás la zona elegida.
- **Pesas**: botón "Serie hecha" con descanso y vibración; en watchOS 11 se puede presionar con el **doble toque**.
- **Botón de Acción** (Ultra): Ajustes del reloj › Botón de Acción › Entreno › NutriDúo, y elegir el tipo de entreno.
- Al terminar se guarda en Apple Salud con su ruta y el iPhone lo copia a Ejercicio (con series, desnivel y potencia).

## Mi gym y modo viaje

Al empezar una rutina, NutriDúo pregunta dónde entrenás (Mi gym, Viajando u otro lugar) y qué equipo y máquinas hay.
Lo que falte se cambia por el ejercicio más parecido del mismo músculo con el equipo disponible. La rutina guardada no cambia.
Cada lugar recuerda sus máquinas para la próxima vez.

## Entrenador con IA y resumen del domingo

- **Resumen de la semana** (Más › Resumen de la semana; aparece en el Panel domingo y lunes): lo que mejoró, lo que falta y la comparación con la semana anterior.
- **Entrenador** (Más › Entrenador con IA): recuperación de hoy, la rutina que toca con los pesos sugeridos y consejos de la IA.
  La app manda al Worker (`/entrenador`) solo los números de la semana, sin nombre ni fotos.
  Después de actualizar `worker/src/index.ts` hay que volver a publicar el Worker: `cd worker && npx wrangler deploy`.

## Notificaciones

Más › Notificaciones. Todas son locales (no hace falta servidor de push):
- Fin del descanso entre series, con el teléfono bloqueado.
- Recordatorios de comidas (solo si esa comida no está anotada) y de pesarse (solo si ese día no hay pesaje).
- Resumen del domingo (6 p. m.) y check-in semanal (9 a. m. del día elegido).
- Cuando la pareja cierra Moverse o los tres anillos: una tarea en segundo plano (expo-background-task) revisa Supabase; iOS decide cada cuánto corre.

## Privacidad en pareja

Todo empieza privado. Cuando los dos están unidos con el código de pareja, la app pregunta de a una cosa por vez qué quiere compartir cada uno (comida, peso, actividad, entrenos, sueño, recuperación, ciclo, alimentos propios, racha). Lo que no se comparte se sube vacío y la otra persona ve "Privado". Se cambia en Más › Qué comparto.

## Ciclo menstrual

Para el perfil femenino: calendario, flujo, síntomas y notas, predicción de la próxima regla y de la ventana fértil, y la fase del día con consejos. Lee el flujo de Apple Salud. Solo se comparte si ella lo elige.

## Kilos y libras

Todos los pesos (corporal y del gym) se muestran en las dos unidades. En Más › Peso se elige cuál va primero; en el pesaje y al entrenar se puede escribir en cualquiera de las dos.

## Funciones nuevas (informe de apps similares)

- **Comida:** registro por voz, nota para corregir la foto, "¿olvidaste el aceite?", foto de etiqueta para crear un alimento compartido, porción distinta para cada uno, copiar comidas a otros días, favoritos, solo calorías, agua, ayuno, alcohol, metas parciales, receta desde enlace o foto, plan semanal con lista de compras y un gasto calculado con la tendencia de peso y los pasos.
- **Pareja:** racha que perdona un mal día, ánimos de un toque, misión semanal en equipo y resumen del año.
- **Gym:** notas fijas por ejercicio, la vez anterior a la vista, series de calentamiento, al fallo y drop set, superseries, calculadora de discos en kg o lb, saltos de peso del gym, puntaje de fuerza, récords del año y bloques de 4 semanas con semana suave.
- **Recuperación y sueño:** modo pausa o enfermedad, "¿cómo me siento?", puntaje de sueño, deuda y hora para acostarse, aviso de señales nocturnas raras, diario de hábitos contra el sueño y meta de esfuerzo con la carga de 7 contra 28 días.
- **Fuera de la app:** widget de calorías y proteína que faltan (inicio y pantalla de bloqueo), descanso entre series en la pantalla de bloqueo y la isla dinámica, y en el Ultra el botón de Acción: la primera pulsación empieza el entreno, las siguientes marcan serie (pesas) o vuelta (lo demás), y Acción + botón lateral pausa o reanuda.

El servicio de IA tiene rutas nuevas (`/etiqueta` y `/receta`): hay que volver a publicarlo. Las tablas nuevas de la nube están en `supabase/esquema.sql`.

## Copias de seguridad

- **iCloud:** una copia por día de los datos de cada persona en su propio iCloud (carpeta privada de la app; se guardan 14). Se recupera en Más › Copia de seguridad.
- **Server de la casa:** opcional y apagado al principio; cada persona decide. El teléfono sube la copia al servicio de Cloudflare (`/respaldos`, guardada en KV hasta 30 días) y la PC con Windows la baja cada hora con `servidor/respaldo-nutriduo.ps1` y la borra del servicio. La PC no necesita estar abierta a internet. Instrucciones en `servidor/LEEME.md`.
- El servicio necesita el espacio KV `RESPALDOS` en `worker/wrangler.toml` y el secreto `CLAVE_SERVER` (solo lo usa la PC).

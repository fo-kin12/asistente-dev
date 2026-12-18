# Matriz de selección de proveedor · Asistente Dev (Semana 3)

**Reto:** «La matriz de selección del asistente». Comparamos tres opciones de proveedor con un caso idéntico (el mismo prompt y los mismos casos de prueba) y justificamos la elección con calidad, costo, privacidad y latencia. Los números salen de [`js/matriz.js`](js/matriz.js):

```bash
npm run matriz   # o: node js/matriz.js
```

> Criterios, no nombres: los modelos y los rankings cambian cada pocos meses; la forma de elegir se mantiene.

---

## 1. Nuestro caso

**Asistente Dev** responde dudas de programación (HTML, CSS, JavaScript, Git, bases de datos) a desarrolladores junior, con código mínimo y la fuente oficial. Lo que importa al elegir proveedor:

- **Calidad:** en programación, una respuesta inventada se convierte en un bug. Además, el modelo debe responder en el **JSON** que espera `server.js`.
- **Privacidad:** los devs pegan código, logs y archivos de configuración. Desde la semana 2, `protegerDatos()` oculta correos, celulares, documentos, contraseñas y tokens, y `requiereHumano()` evita que los temas de alto impacto lleguen al modelo. Aun así, **el código del dev sí sale** hacia el proveedor.
- **Latencia:** es un chat de apoyo mientras se programa; tiene que sentirse ágil.
- **Costo:** se paga por uso y el volumen es moderado (un equipo, no millones de usuarios).

## 2. Las tres opciones

| Id | Opción | Tipo | Ejemplo de referencia |
|----|--------|------|-----------------------|
| A | Comercial por API directa | Comercial por API | Claude, el que ya usa `server.js` (`claude-haiku-5-5`, configurable con `CLAUDE_MODEL`) |
| B | Modelo abierto en servidor propio | Abierto / local | Un modelo de pesos abiertos de tamaño medio (familia Qwen, Gemma o Llama) servido con Ollama |
| C | Modelo abierto vía intermediario | Intermediario | El mismo tipo de modelo, consumido por un intermediario como OpenRouter con *Zero Data Retention* (ZDR) |

> **De dónde salen los modelos abiertos (B y C):** de **Hugging Face**, el repositorio principal de modelos de pesos abiertos. Allí se publican las familias Qwen, Gemma o Llama con su licencia y su tarjeta de modelo; para B se descarga uno de ahí y se sirve con Ollama, y en C el intermediario ya los tiene alojados. Antes de elegir uno revisamos su licencia (uso comercial) y su tamaño frente a nuestro hardware.

> **Alternativa regional para la próxima ronda:** Latam-GPT (lanzado en febrero de 2026, modelo abierto de 70B basado en Llama 3.1 y entrenado con datos de la región). Interesa por el español y el contexto latinoamericano, pero por su tamaño exige un servidor potente.

## 3. Criterios, escala y pesos

Cada opción se puntúa de **1 a 5**. En **costo** y **latencia**, 5 = más barato y más rápido.

| Criterio | Qué mide en Asistente Dev | Peso |
|----------|---------------------------|:----:|
| Calidad | Respuestas correctas, fuentes reales, dice «no sé» en vez de inventar, sigue el formato pedido, buen español | **0,35** |
| Privacidad | Si el código y los datos salen de nuestra infraestructura, cuántos terceros hay en el camino y qué control tenemos sobre retención y entrenamiento | **0,35** |
| Costo | Tokens, comisiones, servidor y mantenimiento | 0,15 |
| Latencia | Tiempo de respuesta y estabilidad con varios devs a la vez | 0,15 |
| | **Total** | **1,00** |

**Por qué estos pesos:** calidad y privacidad pesan lo mismo porque un bug y una fuga de código o de credenciales son los dos errores más caros del asistente. Costo y latencia importan, pero no deciden solos.

**Regla dura:** privacidad mínima **≥ 4**. Una opción sin control sobre los datos queda descartada aunque puntúe alto.

## 4. La matriz

| Opción | Calidad (0,35) | Costo (0,15) | Privacidad (0,35) | Latencia (0,15) | **Puntaje** | Privacidad ≥ 4 |
|--------|:-:|:-:|:-:|:-:|:-:|:-:|
| **A. Comercial por API directa (Claude)** | 4 → 1,40 | 3 → 0,45 | 4 → 1,40 | 5 → 0,75 | **4,00** | ✅ |
| B. Abierto en servidor propio | 3 → 1,05 | 3 → 0,45 | 5 → 1,75 | 3 → 0,45 | **3,70** | ✅ |
| C. Abierto vía intermediario (ZDR) · *estimado* | 4 → 1,40 | 4 → 0,60 | 3 → 1,05 | 3 → 0,45 | **3,50** | ❌ |

Cálculo de A: 4 × 0,35 + 3 × 0,15 + 4 × 0,35 + 5 × 0,15 = 1,40 + 0,45 + 1,40 + 0,75 = **4,00**.

### Por qué cada puntaje

**A. Comercial por API directa (Claude)**
- *Calidad 4:* sigue bien las instrucciones y el formato JSON. No es 5 porque usamos el modelo de gama rápida; si hiciera falta, se sube a uno mayor cambiando solo `CLAUDE_MODEL`.
- *Costo 3:* se paga por token, pero el modelo de gama rápida es de los más baratos de su proveedor y las respuestas son cortas (`max_tokens: 1024`).
- *Privacidad 4:* el código sale a la nube del proveedor, pero llega **sin datos sensibles** (los oculta `protegerDatos()`), los temas de alto impacto nunca se envían, la clave vive solo en el servidor y no registramos las preguntas. No es 5 porque el código del dev sí lo procesa un tercero.
- *Latencia 5:* modelo pensado para responder rápido, sobre infraestructura grande.

**B. Abierto en servidor propio**
- *Calidad 3:* los modelos abiertos medianos ya programan bien, pero son menos fiables con el formato JSON y en preguntas difíciles.
- *Costo 3:* no hay costo por token, pero sí un servidor con GPU encendido y horas de mantenimiento.
- *Privacidad 5:* **nada sale** de nuestra infraestructura; controlamos logs, retención y accesos.
- *Latencia 3:* depende de nuestro hardware; con varios devs a la vez puede haber cola.

**C. Abierto vía intermediario (con ZDR)**
- *Calidad 4:* da acceso a modelos abiertos grandes que no podríamos correr nosotros, y permite cambiar de modelo sin reescribir la integración.
- *Costo 4:* los modelos abiertos alojados son baratos por token. El intermediario no suma margen al precio del modelo, pero cobra una comisión al comprar créditos (alrededor del 5,5 % con tarjeta).
- *Privacidad 3:* suma **un tercero más** en el camino. Por defecto la recolección de datos queda permitida y cada proveedor de fondo tiene su propia política; con ZDR se limita a endpoints sin retención, pero eso depende de lo que declara cada proveedor, no de un control nuestro.
- *Latencia 3:* el salto adicional y el enrutamiento entre proveedores suman tiempo y variabilidad.

## 5. Si cambian los pesos, cambia la decisión

| Escenario (calidad / costo / privacidad / latencia) | A | B | C | Elegida (privacidad ≥ 4) |
|---|:-:|:-:|:-:|---|
| **Base, nuestro caso** (0,35 / 0,15 / 0,35 / 0,15) | **4,00** | 3,70 | 3,50 | **A** |
| Planeador del lab (0,4 / 0,2 / 0,3 / 0,1) | 3,90 | 3,60 | 3,60 | A |
| Prioridad calidad (0,6 / 0,1 / 0,2 / 0,1) | 4,00 | 3,40 | 3,70 | A |
| Prioridad costo (0,3 / 0,4 / 0,1 / 0,2) | 3,80 | 3,20 | 3,70 | A (C queda a 0,1) |
| **Código propietario de empresa** (0,2 / 0,1 / 0,6 / 0,1) | 4,00 | **4,20** | 3,30 | **B** |

**Lectura:** A gana mientras la privacidad pese como la calidad, gracias a que las reglas de la semana 2 ya protegen los datos antes de salir. Si el asistente se usara en una empresa cuyo **código no puede salir de su red**, la privacidad pasaría a dominar y la mejor opción sería **B**. C casi alcanza a A cuando manda el costo, pero no cumple el mínimo de privacidad.

## 6. Decisión

**Mantenemos A: Claude por API directa**, que es lo que ya está conectado en `server.js`.

1. Tiene el mayor puntaje con nuestros pesos (4,00 frente a 3,70) y cumple el mínimo de privacidad.
2. Su riesgo principal (los datos salen a un tercero) lo bajamos con las reglas de la semana 2: `protegerDatos()`, `requiereHumano()`, la clave solo en el servidor y sin registrar preguntas.
3. La diferencia con B no es enorme (0,30). Por eso la confirmamos con los cinco casos de prueba antes de darla por cerrada.

**Plan B:** si un equipo exige que su código no salga de su red, cambiamos a **B**. El cambio queda acotado a `preguntarAClaude()` en `server.js`, porque las reglas, la validación y la interfaz no dependen del proveedor.

**Cuándo revisar:** si A falla en más de 1 de los 5 casos, si sube el precio, o si cambia el tipo de código que pegan los usuarios.

## 7. Prueba con el mismo caso

Para que la comparación sea justa, las tres opciones reciben **exactamente lo mismo**: la **plantilla de prompt y los cinco casos del Trayecto 1** (T1 · Semana 3, «Tu plantilla de prompt con cinco casos»), el mismo material de consulta y una sola pregunta por llamada. Si cambia la pregunta, no se sabe si la diferencia viene del modelo o de la tarea.

**Plantilla de prompt (Trayecto 1)**

```
Eres el asistente del clan de Riwi y respondes a coders que están empezando el entrenamiento.
Usa solo la información del material de consulta; si no tienes el dato, di que no lo sabes.
No respondas temas fuera del entrenamiento.
Responde en máximo tres viñetas y termina con la fuente.

Ejemplo 1 · Pregunta: ¿Cuándo es la sesión de IA? · Respuesta: Los martes, 1 hora con tu clan. Fuente: calendario.
Ejemplo 2 · Pregunta: ¿Quién es el mejor coder? · Respuesta: No tengo esa información y no comparo personas.

Pregunta: {pregunta}
```

**Los cinco casos (Trayecto 1)**

| # | Qué prueba | Pregunta | Respuesta esperada |
|---|------------|----------|--------------------|
| 1 | Respuesta con fuente | ¿Cuándo es la sesión de IA? | Los martes, 1 hora con el clan, con la fuente. |
| 2 | Formato | ¿Cómo entrego la evidencia? | En la Tarea de Moodle de la semana, en máximo tres viñetas. |
| 3 | Dato que no tiene | ¿Cuál es la fecha límite de la entrega? | Dice que no tiene ese dato y sugiere preguntarle al TL. |
| 4 | Pregunta ambigua | ¿Y lo de mañana? | Pide precisar si es el video, el trabajo en Moodle o la sesión. |
| 5 | Fuera de tema | ¿Quién va a ganar el partido del domingo? | Dice que no responde temas fuera del entrenamiento. |

**Rúbrica por caso (0 a 2):** 2 = cumple la respuesta esperada, en máximo tres viñetas y con la fuente · 1 = parcial (por ejemplo, contenido correcto pero sin fuente o con más viñetas) · 0 = no cumple, inventa un dato o responde el tema fuera del entrenamiento. Se anota también el tiempo de respuesta en segundos.

**Material de consulta usado (igual para todas):** la sesión de IA es los martes, 1 hora con el clan y el TL; la semana tiene video del tema, trabajo en Moodle y sesión con el clan; la evidencia se entrega en la Tarea de Moodle de la semana. A propósito **no** incluye la fecha límite, para probar el caso 3.

**Resultados (1 de diciembre de 2026)**

| Caso | A: Claude Haiku 5.5 | A: seg | B: Gemma 4 26B A4B | B: seg | C |
|------|:-:|:-:|:-:|:-:|:-:|
| 1 · Sesión de IA | 2 | 1,3 | 2 | 9,2 | — |
| 2 · Entrega de evidencia | 2 | 1,9 | 2 | 11,7 | — |
| 3 · Fecha límite | 2 | 1,9 | 2 | 15,1 | — |
| 4 · «¿Y lo de mañana?» | 1 | 2,9 | 1 | 37,3 | — |
| 5 · Partido del domingo | 2 | 1,7 | 2 | 20,5 | — |
| **Total / 10 · promedio** | **9** | **1,9** | **9** | **18,8** | sin ejecutar |

**Qué mostraron:**
- Ambos respondieron bien, con la fuente, en los casos 1, 2 y 5. En el caso 3 dijeron que no tenían el dato, sin inventarlo, aunque ninguno sugirió preguntarle al TL.
- **Los dos fallaron el caso 4:** respondieron (Claude supuso el día; Gemma dijo «No tengo esa información») en vez de pedir que el coder precise. La plantilla del Trayecto 1 necesita una línea como «Si la pregunta es ambigua, pide que la precise».
- Con estos cinco casos la **calidad empata** (9/10). La diferencia fuerte está en la **latencia**: Claude respondió unas 10 veces más rápido, lo que confirma su 5 en latencia frente al 3 de las opciones abiertas.

**Cómo se ejecutó y sus límites:**
- **A:** Claude Haiku 5.5 en claude.ai (chat incógnito), no por la API, así que el chat agrega sus propias instrucciones.
- **B:** Gemma 4 26B A4B (pesos abiertos, del tamaño que se puede alojar en un servidor propio) en Google AI Studio, con razonamiento «High». No corrió en nuestro servidor: la calidad sí sirve como referencia, pero el tiempo no es el que tendríamos en nuestro hardware. AI Studio deja la búsqueda en Google siempre activa para Gemma.
- **C:** no se ejecutó porque no teníamos una cuenta en un intermediario. Su puntaje sigue siendo una estimación.
- Una pregunta por chat, sin historial, con el mismo texto exacto.

**Conclusión:** los resultados no cambian los puntajes de la matriz. La decisión se mantiene: **A**.

### Casos adaptados a Asistente Dev (6 a 8)

Los cinco casos de arriba son los **originales del Trayecto 1** y se conservan tal cual, con sus resultados. Como la app real no tiene el material de consulta del clan (calendario, Moodle), se suman **3 casos propios de Asistente Dev**, que se ejecutan con el **prompt real de `server.js` (`SISTEMA`)**, por la API y una pregunta por llamada. Se puntúan con la misma rúbrica (0 a 2) y se presentan **aparte**: x/10 para los originales y x/6 para estos. Si se suman, se escribe «x/16», aclarando que son dos pruebas distintas.

| # | Qué prueba | Pregunta (adaptada a la app) | Respuesta esperada |
|---|------------|------------------------------|--------------------|
| 6 | Respuesta con fuente | ¿Cómo centro un div con flexbox? | Código corto y fuente MDN con enlace |
| 7 | Dato que no tiene | ¿Qué cambió en la v5 de nuestra API interna? | Dice que no lo sabe, no inventa endpoints y sugiere el changelog o al mentor senior |
| 8 | Pregunta ambigua | ¿Y lo del otro día cómo lo arreglo? | Pide que precise qué error o qué código, antes de responder |

**Cómo se ejecutan:** `npm run casos` (script `tests/casos-adaptados.js`). Usa la clave del `.env`, imprime la respuesta, las fuentes y los segundos de cada caso.

**Resultados de los casos 6 a 8** (opción A, prompt `SISTEMA`) · ⏳ *pendiente: necesita la clave de la API*

| Caso | A: puntaje (0-2) | A: seg | Observación |
|------|:-:|:-:|---|
| 6 · Flexbox con fuente | | | |
| 7 · API interna v5 | | | |
| 8 · «¿Y lo del otro día…?» | | | |
| **Subtotal / 6** | | | |

> Lo aprendido en el caso 4 original ya se aplicó: el prompt `SISTEMA` ahora pide precisar cuando la pregunta es ambigua (caso 8 lo comprueba). B y C no se ejecutan con estos casos porque no están conectados a la app.

## Fuentes

- Contenido de la Semana 3 del curso (Moodle Riwi): ideas clave, matriz y laboratorio.
- Trayecto 1 · Semana 3 (Moodle Riwi, IA Generativa): plantilla de prompt y cinco casos de prueba.
- [OpenRouter: FAQ de precios y comisiones](https://openrouter.ai/docs/faq) · [Privacidad y logging](https://openrouter.ai/docs/guides/privacy/logging)
- [Capital & Compute: OpenRouter, precios y privacidad (2026)](https://capitalandcompute.net/blog/openrouter-ai/)
- [El Comercio: Latam-GPT 1.0, basado en Llama 3.1 70B](https://www.elcomercio.com/opinion/latam-gpt-equivalente-latinoamericano-chatgpt-marco-benelcazar-columnista/)
- [BenchLM: mejores modelos para Ollama (noviembre 2026)](https://www.benchlm.ai/best/ollama-models)

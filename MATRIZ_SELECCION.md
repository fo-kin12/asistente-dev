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
| C. Abierto vía intermediario (ZDR) | 4 → 1,40 | 4 → 0,60 | 3 → 1,05 | 3 → 0,45 | **3,50** | ❌ |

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

**Resultados (llenar al ejecutar)**

| Caso | A: puntos | A: seg | B: puntos | B: seg | C: puntos | C: seg |
|------|:-:|:-:|:-:|:-:|:-:|:-:|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |
| **Total / 10** | | | | | | |

Con los resultados se ajustan la **calidad** (puntos) y la **latencia** (promedio de segundos) en `js/matriz.js` y se vuelve a calcular.

## Fuentes

- Contenido de la Semana 3 del curso (Moodle Riwi): ideas clave, matriz y laboratorio.
- Trayecto 1 · Semana 3 (Moodle Riwi, IA Generativa): plantilla de prompt y cinco casos de prueba.
- [OpenRouter: FAQ de precios y comisiones](https://openrouter.ai/docs/faq) · [Privacidad y logging](https://openrouter.ai/docs/guides/privacy/logging)
- [Capital & Compute: OpenRouter, precios y privacidad (2026)](https://capitalandcompute.net/blog/openrouter-ai/)
- [El Comercio: Latam-GPT 1.0, basado en Llama 3.1 70B](https://www.elcomercio.com/opinion/latam-gpt-equivalente-latinoamericano-chatgpt-marco-benelcazar-columnista/)
- [BenchLM: mejores modelos para Ollama (noviembre 2026)](https://www.benchlm.ai/best/ollama-models)

# Bitácora · Semana 3 · Ecosistema de modelos y proveedores

**Fecha:** 1 de diciembre de 2026
**Curso:** DL_MEDC8+ · T2.2 - IA (Moodle Riwi) → Semana 3 → 🚀 Reto
**Reto:** comparar tres opciones de proveedor con un caso idéntico y justificar la elección con una matriz de calidad, costo, privacidad y latencia.

---

## 1. Lectura del reto

**Qué hice:** leí las pestañas de la Semana 3: Misión, Aprende (ideas clave, tarjetas, quiz), Reto, Recursos y Cierre.
**Qué encontré:** el reto tiene tres partes:
1. Práctica «¿Qué tipo de opción es?»: clasificar 7 tarjetas.
2. Laboratorio «La matriz de selección»: programar `puntaje`, `ranking` y `elegir` (5 misiones).
3. Evidencia: la matriz de selección de proveedor para el asistente, con su justificación.

## 2. Práctica «¿Qué tipo de opción es?» → 7/7 ✅

**Cómo:** apliqué el criterio de cada familia. Si se paga por tokens y es lo más capaz, es comercial. Si los datos no salen o depende de mi hardware, es abierto o local. Si es una sola API para muchos modelos, es intermediario.

| Tarjeta | Grupo |
|---------|-------|
| Pagas por tokens y la empresa procesa tus datos en su nube | Comercial por API |
| Suele ser el más capaz del momento | Comercial por API |
| Descargas los pesos y lo ajustas a tu caso | Abierto o local |
| Los datos no salen de tu servidor | Abierto o local |
| La velocidad depende de tu propio hardware | Abierto o local |
| Una sola API para probar muchos modelos | Intermediario |
| Cambias de modelo sin reescribir la integración | Intermediario |

**Resultado:** «¡Perfecto! Todo está en su lugar».

## 3. Laboratorio «La matriz de selección» → 5/5 misiones ✅

```js
function puntaje(opcion, pesos) {
  const total =
    opcion.calidad * pesos.calidad +
    opcion.costo * pesos.costo +
    opcion.privacidad * pesos.privacidad +
    opcion.latencia * pesos.latencia;
  return Math.round(total * 100) / 100;
}

function ranking(opciones, pesos) {
  return [...opciones]
    .sort((a, b) => puntaje(b, pesos) - puntaje(a, pesos))
    .map((o) => o.nombre);
}

function elegir(opciones, pesos, minimo) {
  const validas = opciones.filter((o) => o.privacidad >= minimo);
  if (validas.length === 0) return null;
  return ranking(validas, pesos)[0];
}
```

**Decisiones técnicas:**
- `Math.round(x * 100) / 100` para que 3,7 no salga como 3.6999999.
- `[...opciones]` porque `sort` modifica el arreglo original (misión 4).
- `elegir` reutiliza `ranking` para no duplicar lógica.

**Resultado:** las 5 misiones en verde y «¡Misión cumplida, coder!». La consola mostró el modelo en servidor propio de primero; con calidad 0,6, la decisión cambió al comercial.

## 4. Evidencia: la matriz de Asistente Dev

**Archivos:** [`MATRIZ_SELECCION.md`](../MATRIZ_SELECCION.md) y [`js/matriz.js`](../js/matriz.js).

**Cómo, paso a paso:**
1. **Partí de nuestro proyecto real:** Asistente Dev ya habla con Claude desde `server.js` y aplica las reglas de la semana 2 antes de enviar nada.
2. **Elegí tres opciones por tipo, no por marca:** (A) Claude por API directa, la actual; (B) modelo abierto en servidor propio; (C) modelo abierto vía intermediario con ZDR.
3. **Investigué datos actuales** para justificar los puntajes: comisión y políticas de privacidad del intermediario, modelos abiertos que corren en Ollama y la alternativa regional Latam-GPT.
4. **Asigné pesos** (calidad 0,35, privacidad 0,35, costo 0,15, latencia 0,15) y una regla dura de privacidad ≥ 4.
5. **Programé la matriz** reutilizando las funciones del laboratorio, con validación de que los pesos sumen 1. Se ejecuta con `npm run matriz`.
6. **Hice el análisis de sensibilidad** con cinco escenarios de pesos.
7. **Armé la prueba con el mismo caso**, como pide el reto: la **plantilla de prompt y los cinco casos del Trayecto 1** (T1 · Semana 3, sacados del laboratorio «Tu plantilla de prompt con cinco casos» en Moodle): con fuente, formato, dato que no tiene, pregunta ambigua y fuera de tema. Les agregué una rúbrica de 0 a 2.

**Resultado:**

| Opción | Puntaje | Privacidad ≥ 4 |
|--------|:-:|:-:|
| A. Claude por API directa | **4,00** | ✅ |
| B. Abierto en servidor propio | 3,70 | ✅ |
| C. Abierto vía intermediario (ZDR) · *estimado, sin ejecutar* | 3,50 | ❌ |

**Decisión:** mantener **A**. Gana con nuestros pesos, y su riesgo (el código sale a un tercero) ya lo reducen las reglas de la semana 2. Si un equipo exigiera que su código no salga de su red, ganaría **B** (escenario «Código propietario de empresa»: 4,20 frente a 4,00).

**Aprendizaje clave:** la matriz no dice cuál es el mejor modelo, sino cuál encaja mejor con nuestras prioridades. Las decisiones de la semana 2 (ocultar datos antes de enviar) cambiaron la puntuación de privacidad de la opción comercial, así que las semanas se conectan entre sí.

## 5. Ejecución de los cinco casos

**Cómo:** envié la misma plantilla, con el mismo material de consulta, una pregunta por chat y sin historial:
- **A, Claude Haiku 5.5:** en claude.ai, en chat incógnito.
- **B, Gemma 4 26B A4B** (pesos abiertos, del tamaño que se puede alojar en un servidor propio): en Google AI Studio, en chat temporal.
- **C:** no se ejecutó porque no teníamos una cuenta en un intermediario. Su puntaje sigue siendo una estimación.

**Casos adaptados a la app (6 a 8):** después de la revisión con el checklist se agregaron tres casos propios de Asistente Dev (flexbox con fuente, API interna v5 y «¿Y lo del otro día cómo lo arreglo?»), que se ejecutan con el prompt real de `server.js` mediante `npm run casos`. Sus resultados van en una tabla aparte de `MATRIZ_SELECCION.md` §7 y quedan pendientes hasta probarlos con la clave de la API. Los cinco casos originales y sus resultados no se tocaron.

| | Claude Haiku 5.5 | Gemma 4 26B A4B |
|---|:-:|:-:|
| Puntos (de 10) | 9 | 9 |
| Tiempo promedio | 1,9 s | 18,8 s |

**Hallazgos:**
- Los dos fallaron el caso 4 («¿Y lo de mañana?»): respondieron en vez de pedir que el coder precise. La plantilla del Trayecto 1 necesita una instrucción para preguntas ambiguas.
- La calidad empató; la latencia confirma la ventaja de A.
- La decisión no cambia: **A**.

**Límites:**
- Claude se probó en claude.ai, no por la API.
- Gemma corrió en los servidores de Google con búsqueda en Google obligatoria, no en nuestro servidor.

## 6. Pendientes (fuera del reto)

- [ ] Responder el *Review de la semana* (pestaña 🏁 Cierre).

## 7. Herramientas

- Moodle Riwi (laboratorios embebidos, sin instalar nada).
- Node.js para ejecutar `js/matriz.js`.
- claude.ai (chat incógnito) y Google AI Studio (chat temporal) para ejecutar los cinco casos.
- Búsqueda web para precios, políticas de privacidad y estado de los modelos.
- Asistencia de IA (Claude) para resolver los laboratorios, investigar y redactar. Los pesos y la decisión deben ser revisados por el clan.

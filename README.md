# Asistente Dev · Maqueta (Semana 1)

🌐 **Demo en vivo (GitHub Pages, modo maqueta):** https://fo-kin12.github.io/asistente-dev/  
Para respuestas reales de Claude, clona el repositorio y sigue [Conectar Claude](#-conectar-claude-respuestas-reales).

Prototipo en HTML y CSS de un **asistente de conocimiento para desarrolladores**: responde dudas de programación (HTML, CSS, JavaScript, Git, bases de datos) citando la documentación oficial. Todavía no hay un modelo conectado: es la maqueta.

Abre la carpeta en VS Code, haz clic derecho en `index.html` → **Open with Live Server** (o ábrelo en el navegador) y mira cómo los estados **cambian solos cada 4 segundos** en la misma pantalla (vacío → cargando → respuesta → error → tema delicado → mentor), solo con CSS. **Escribe una pregunta** para probar las reglas de uso responsable de la semana 2. Para que responda Claude de verdad, mira [Conectar Claude](#-conectar-claude-respuestas-reales). Toca un paso del indicador para dejarlo fijo y **▶ Reproducir solo** para volver al ciclo.

## 🤖 Conectar Claude (respuestas reales)

Asistente Dev puede responder con **Claude** a través de un servidor propio. La clave de la API vive en el servidor y **nunca llega al navegador**.

```
Página  ──/api/preguntar──►  server.js (reglas + clave en .env)  ──►  API de Claude
        ◄──── respuesta ────                                      ◄──
```

**1. Crea tu clave** en la consola de Claude: https://platform.claude.com (la API se paga por uso, aparte de claude.ai).

**2. Crea el archivo `.env`** copiando `.env.example` y pon tu clave:

```
ANTHROPIC_API_KEY=tu-clave-aquí
```

**3. Arranca el servidor** (Node.js 18 o superior, sin instalar paquetes):

```bash
npm start        # o: node server.js
```

**4. Abre** http://localhost:3000. La insignia de la ventana dice **● Claude conectado**.

> Si abres la página con Live Server o sin clave, funciona en **modo maqueta** (respuestas de ejemplo).

### ¿No funciona? Ejecuta el diagnóstico

```bash
npm run diagnostico
```

Revisa Node.js, el archivo `.env` y la clave (sin mostrarla), y hace una pregunta mínima a Claude. Te dice exactamente qué corregir:

| Mensaje | Qué hacer |
|---|---|
| No encontré el archivo .env | Copia `.env.example`, renombra la copia a `.env` (en la carpeta del proyecto, junto a `server.js`) |
| El archivo se llama «.env.txt» | Windows oculta la extensión: renómbralo a `.env` |
| Todavía tiene el texto de ejemplo | Reemplaza `pon-aqui-tu-clave` por tu clave y **guarda** (Ctrl+S) |
| La clave no es válida o fue revocada | Crea una clave nueva en platform.claude.com y pégala completa |
| Tu cuenta no tiene saldo | Agrega créditos en platform.claude.com (Billing) |
| No pudo conectarse a internet | Revisa la conexión, el proxy o el antivirus |

Recuerda: después de cambiar el `.env`, **detén el servidor (Ctrl+C) y vuelve a ejecutar `npm start`**, y abre **http://localhost:3000** (no Live Server).

**Qué hace el servidor:**
- Vuelve a aplicar las reglas de la semana 2: oculta datos y no envía a Claude los temas de alto impacto.
- Le da a Claude sus instrucciones (prompt de sistema): respuestas cortas, citar documentación oficial, decir «no sé» en vez de inventar, no decidir sobre personas, salud, dinero ni producción.
- Valida la respuesta: solo enlaces `https`, texto plano (sin HTML), límites de tamaño.
- Solo sirve `index.html`, `css/`, `js/` y `docs/`: el `.env` y el `server.js` no se pueden abrir desde el navegador.
- No guarda ni registra el contenido de las preguntas.

> Las fuentes las cita el propio modelo. En la etapa de **recuperación con fuentes (RAG)** del macro reto, saldrán de nuestros propios documentos.

## Semana 2 · IA responsable desde el inicio

**Reto:** «Tres situaciones, tres decisiones». La evidencia es la lista de decisiones de uso responsable aplicada al asistente: 📄 **[DECISIONES.md](DECISIONES.md)**.

Las decisiones se convirtieron en código ([`js/reglas.js`](js/reglas.js)) y el formulario ya las usa ([`js/app.js`](js/app.js)):

| Regla | Función | Qué hace en la interfaz |
|---|---|---|
| 🔒 Privacidad | `protegerDatos(texto)` | Oculta correos, celulares, documentos, tarjetas, contraseñas y tokens antes de enviar, y avisa cuántos datos protegió |
| 🙋 Alto impacto | `requiereHumano(pregunta)` | Salud, dinero, notas, decisiones sobre personas o producción → «Tema delicado» y mentor, sin consultar al modelo |
| 📢 Divulgación | `aviso(fuentes)` | Bajo cada respuesta: «Respuesta generada con IA a partir de N fuentes: …»; sin fuentes, lo advierte |

Pruebas (las 7 misiones del laboratorio y 6 propias para devs):

```bash
node tests/reglas.test.js
```

## Semana 3 · Ecosistema de modelos y proveedores

**Reto:** «La matriz de selección del asistente». La evidencia es la matriz de selección de proveedor: 📄 **[MATRIZ_SELECCION.md](MATRIZ_SELECCION.md)**. Bitácora del reto: [docs/bitacora-semana3.md](docs/bitacora-semana3.md).

| Opción | Puntaje | Privacidad ≥ 4 |
|---|:-:|:-:|
| **A. Claude por API directa (la actual)** | **4,00** | ✅ |
| B. Modelo abierto en servidor propio | 3,70 | ✅ |
| C. Modelo abierto vía intermediario (ZDR) · *estimado* | 3,50 | ❌ |

Pesos: calidad 0,35 · privacidad 0,35 · costo 0,15 · latencia 0,15. **Decisión:** mantener Claude. Si el código de un equipo no pudiera salir de su red, ganaría el modelo en servidor propio.

```bash
npm run matriz   # puntajes, ranking y elección en 5 escenarios de pesos
```

## Estructura

```
asistente-dev/
├── server.js                 # servidor: reglas + conexión segura con Claude (prompt SISTEMA)
├── .env.example              # plantilla para tu clave (el .env real no se sube)
├── diagnostico.js            # npm run diagnostico: revisa la conexión con Claude
├── package.json              # npm start / npm test / npm run diagnostico / sesgo / casos / matriz
├── LICENSE                   # MIT
├── index.html                # la interfaz (estados, formulario, reglas y avisos visibles)
├── css/styles.css            # diseño y ciclo automático de estados (solo CSS)
├── js/reglas.js              # semana 2: protegerDatos, requiereHumano, motivoHumano, aviso
├── js/app.js                 # conecta el formulario con las reglas y el servidor (+ Reintentar)
├── js/matriz.js              # semana 3: matriz de selección de proveedor
├── tests/
│   ├── reglas.test.js        # reglas de privacidad, alto impacto, aviso y sesgo (npm test)
│   ├── servidor.test.js      # interpretar() y rutas, sin clave de API (npm test)
│   ├── sesgo-modelo.js       # npm run sesgo: sesgo con el modelo real (necesita clave)
│   └── casos-adaptados.js    # npm run casos: casos 6-8 de la matriz con el prompt real (necesita clave)
├── DECISIONES.md             # semana 2: evidencia (lista de decisiones)
├── MATRIZ_SELECCION.md       # semana 3: evidencia (matriz de selección)
├── README.md
└── docs/
    ├── presentacion-semana1.pdf
    ├── prueba-con-otro-equipo.md   # semana 1: guía y registro de la prueba con otro equipo
    ├── prueba-sesgo.md             # semana 2: resultados de la prueba de sesgo
    └── bitacora-semana3.md
```

## Presentación

📽️ [Ver la presentación del reto (PDF)](docs/presentacion-semana1.pdf): versión corta para una exposición de 5 minutos (7 diapositivas).

## Diseño de la interfaz

El chat vive dentro de una **ventana de editor de código**, el entorno natural de un desarrollador:

- **Números de línea** en un canal a la izquierda, como en VS Code (contador CSS).
- **Código con colores de sintaxis** y la fuente en una caja cian, separada de la respuesta.
- El **aviso de límites** aparece como una advertencia de linter, con subrayado ondulado.
- La **línea de tiempo** de la izquierda resalta el estado activo y su barra se llena en 4 s.
- Paleta índigo con violeta (dev), cian (código y fuentes), ámbar (persona/mentor) y coral (error).
- Tipografías: Bricolage Grotesque (interfaz) y JetBrains Mono (código).

## Mercado y caso de uso

**Para quién:** desarrolladores junior y equipos de software que necesitan respuestas rápidas, pero verificables, mientras programan.

**Caso de uso:** un dev tiene una duda técnica («¿cómo centro un div con flexbox?») y quiere una respuesta corta, con código listo para probar y el enlace a la documentación de donde sale.

**Por qué importa el diseño:** en programación una respuesta inventada se convierte en un bug. Por eso el asistente muestra la fuente, admite cuando no sabe, no acepta credenciales y siempre ofrece hablar con un mentor.

## Flujo de interacción

```
[Entra al asistente]
        │
        ▼
1. VACÍO ── ve el aviso de límites, el botón «Hablar con el mentor senior» y 3 sugerencias
        │  escribe en el campo (con ejemplo) o toca una sugerencia
        ▼
2. CARGANDO ── «Buscando en la documentación…» (nunca pantalla en blanco)
        │
        ├──► 3. RESPUESTA ── explicación corta + código + fuente (MDN) + 📋 Copiar + 👍/👎
        │          └─ si no le sirve ──► mentor
        │
        ├──► 4. ERROR / «NO SÉ» ── no encuentra la doc; no inventa endpoints
        │          └─ salidas: revisar el changelog o hablar con un mentor
        │
        └──► 5. TEMA DELICADO ── credenciales o datos de producción: no los procesa
                   └─► 6. MENTOR (una persona del equipo)
```

## Checklist semana 1

- [x] Aviso de límites que dice qué **no** hace el asistente, arriba y junto al campo de la pregunta (`.aviso`, `.aviso-campo`)
- [x] Mensaje del dev (`.mensaje.usuario`), alineado a la derecha
- [x] Respuesta con fuente y enlace (`.fuente`), con bloque de código (`.codigo`)
- [x] Mensaje de error o «no sé» (`.mensaje.asistente.error`), con botón **Reintentar** en los errores de conexión o del servicio
- [x] Formulario con `label`, campo y botón
- [x] Salida a una persona (`.humano`), siempre visible en la cabecera y con a quién se contacta: el mentor senior de turno
- [x] Los cuatro estados: vacío, cargando, respuesta con fuente y error
- [x] Extra: temas delicados (credenciales, producción) derivados a un mentor
- [x] Extra: los estados cambian solos en una sola pantalla (solo CSS)
- [x] Guía de la prueba con otro equipo, con las tareas del ejercicio (cohorte y fecha de entrega) y 3 adaptadas ([guía](docs/prueba-con-otro-equipo.md))
- [ ] Prueba hecha con otro equipo, con lo que corregimos y la segunda ronda (la hacen personas)

## Checklist semana 2

- [x] Tres situaciones evaluadas: dato privado, respuesta sesgada y recomendación de alto impacto ([DECISIONES.md](DECISIONES.md))
- [x] Oculta correo, celular (también con `+57`, espacios o guiones), documento (también con puntos), tarjeta, contraseñas (también dichas en frase) y tokens, sin tocar números cortos
- [x] Detecta alto impacto (salud, dinero, notas, decisiones sobre personas, producción y credenciales) y deriva a una persona, sin derivar dudas técnicas normales como «build de producción»
- [x] La pantalla dice qué se guarda: no guardamos las preguntas (consentimiento y privacidad)
- [x] El aviso cuenta y nombra las fuentes; sin fuentes, advierte
- [x] El prompt ordena evaluar solo el código, sin nombre, género, edad ni origen
- [x] Prueba de sesgo automatizada en la capa de reglas ([docs/prueba-sesgo.md](docs/prueba-sesgo.md))
- [ ] Prueba de sesgo con el modelo real (`npm run sesgo`, necesita la clave de la API)
- [x] Las reglas funcionan en la interfaz y en el servidor, y tienen pruebas (`npm test`)

## Checklist semana 3

- [x] Práctica «¿Qué tipo de opción es?» (7/7) y laboratorio de la matriz (5/5 misiones)
- [x] Tres opciones comparadas: comercial por API, abierto en servidor propio, intermediario
- [x] Cuatro criterios con pesos que suman 1 y una decisión justificada con los números
- [x] Análisis de sensibilidad: con otros pesos cambia la decisión
- [x] Prueba con la misma plantilla de prompt y los cinco casos del Trayecto 1
- [x] Casos ejecutados: Claude Haiku 9/10 (1,9 s) y Gemma 26B 9/10 (18,8 s); el intermediario sigue estimado
- [x] Hugging Face como origen de los modelos abiertos y alternativa regional (Latam-GPT)
- [x] Lo aprendido en el caso 4 se aplicó: el prompt pide precisar las preguntas ambiguas
- [x] Se conservan los cinco casos del clan y se suman 3 adaptados a Asistente Dev
- [ ] Casos 6 a 8 ejecutados con el prompt real (`npm run casos`, necesita la clave de la API)

## Prueba con otro equipo

📋 Guía, tareas y registro: **[docs/prueba-con-otro-equipo.md](docs/prueba-con-otro-equipo.md)**.

**Tareas:** las 4 de Asistente Dev, las 2 del ejercicio del curso (sesión de IA de la cohorte y fecha de entrega del proyecto) y 3 adaptadas a la app (contraseña pegada, notas, qué se guarda).

**Estado:** ⏳ pendiente. Las tablas de observación, correcciones y segunda ronda se completan con los resultados reales del otro equipo.

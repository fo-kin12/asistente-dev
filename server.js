/* =========================================================
   Asistente Dev · Servidor (acceso seguro al modelo)

   - Sirve la página (index.html, css/, js/).
   - Recibe las preguntas en POST /api/preguntar.
   - Vuelve a aplicar las reglas de la semana 2 AQUÍ, en el
     servidor: nunca confiamos solo en el navegador.
   - Llama a la API de Claude con la clave guardada en .env.
     La clave NUNCA llega al navegador.

   Sin dependencias: solo Node.js 18 o superior.
   Arrancar:  node server.js   (o  npm start)
   ========================================================= */

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { protegerDatos, motivoHumano } = require("./js/reglas.js");

// ---------- 1. Configuración desde .env ----------
// Tolera lo que suele pasar en Windows: BOM al inicio, saltos \r\n,
// espacios antes o después de la clave y comillas.
// Lo que diga el .env manda sobre variables viejas del sistema.
function cargarEnv(archivo) {
  if (!fs.existsSync(archivo)) return false;
  const texto = fs.readFileSync(archivo, "utf8").replace(/^\uFEFF/, "");
  for (const linea of texto.split(/\r?\n/)) {
    const m = linea.match(/^\s*(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!m) continue;
    process.env[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2").trim();
  }
  return true;
}
const RUTA_ENV = path.join(__dirname, ".env");
// Las pruebas (tests/servidor.test.js) piden ignorar el .env para no usar
// nunca tu clave real ni gastar créditos.
const ENV_ENCONTRADO = process.env.ASISTENTE_IGNORAR_ENV ? false : cargarEnv(RUTA_ENV);

const CONFIG = {
  clave:   process.env.ANTHROPIC_API_KEY || "",
  modelo:  process.env.CLAUDE_MODEL || "claude-haiku-5-5",
  version: process.env.ANTHROPIC_VERSION || "2026-10-21",
  baseUrl: process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com",
  puerto:  Number(process.env.PORT) || 3000,
  host:    process.env.HOST || "127.0.0.1",   // solo tu computador, por defecto
};

// ---------- Diagnóstico: qué impide conectar con Claude ----------
// Nunca muestra la clave: solo dice qué está mal y cómo arreglarlo.
function problemasDeConfig() {
  const p = [];
  const [mayor] = process.versions.node.split(".").map(Number);
  if (typeof fetch !== "function" || mayor < 18) {
    p.push(`Tu Node.js es la versión ${process.versions.node}. Necesitas la 18 o superior: descárgala en https://nodejs.org`);
  }
  // Sin .env solo es problema si la clave tampoco llegó como variable de entorno
  if (!ENV_ENCONTRADO && !CONFIG.clave) {
    if (fs.existsSync(RUTA_ENV + ".txt")) {
      p.push("El archivo se llama «.env.txt». Renómbralo a «.env» (Windows oculta la extensión .txt).");
    } else {
      p.push(`No encontré el archivo .env en ${__dirname}. Copia .env.example, renombra la copia a «.env» y pon tu clave.`);
    }
    return p;
  }
  const clave = CONFIG.clave;
  if (!clave) p.push("El archivo .env no tiene la línea ANTHROPIC_API_KEY=tu-clave.");
  else if (/pon-aqui|tu-clave/i.test(clave)) p.push("El .env todavía tiene el texto de ejemplo: reemplázalo por tu clave real.");
  else {
    if (/\s/.test(clave)) p.push("La clave tiene espacios o saltos de línea en medio: cópiala de nuevo, completa y en una sola línea.");
    if (!clave.startsWith("sk-ant-")) p.push("Aviso: las claves de la API de Claude normalmente empiezan por «sk-ant-». Revisa que copiaste la clave completa.");
  }
  return p;
}

// Traduce los errores de la API a algo que se pueda arreglar
function explicarError(e) {
  const m = String(e.message || "");
  if (e.status === 401) return "La clave de API no es válida o fue revocada. Crea una nueva en https://platform.claude.com y pégala en .env.";
  if (e.status === 400 && /credit|balance|billing/i.test(m)) return "Tu cuenta de la API no tiene saldo. Agrega créditos en https://platform.claude.com (Billing).";
  if (e.status === 403) return "Tu clave no tiene permiso para usar la API o este modelo. Revisa tu cuenta en https://platform.claude.com.";
  if (e.status === 404) return `El modelo «${CONFIG.modelo}» no existe o no está disponible para tu cuenta. Cambia CLAUDE_MODEL en .env.`;
  if (e.status === 429) return "Demasiadas preguntas seguidas o límite de uso alcanzado. Espera un momento.";
  if (e.status === 529 || e.status === 503) return "La API de Claude está saturada en este momento. Intenta en unos minutos.";
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|certificate/i.test(m + " " + (e.cause?.code || ""))) {
    return "El servidor no pudo conectarse a internet (api.anthropic.com). Revisa tu conexión, proxy o antivirus.";
  }
  return `La API de Claude respondió con un error${e.status ? " " + e.status : ""}: ${m}`;
}

// ---------- 2. Instrucciones para Claude (prompt de sistema) ----------
// Aquí viven las decisiones de diseño de las semanas 1 y 2.
const SISTEMA = `Eres Asistente Dev, un asistente de programación para desarrolladores junior.
Respondes dudas de HTML, CSS, JavaScript, Git, bases de datos y desarrollo web, en español.

Reglas:
- Respuestas cortas y claras. Si ayuda, incluye UN bloque de código mínimo y probado.
- Cita como fuente la documentación oficial (MDN Web Docs, documentación de Node.js, Git, PostgreSQL, etc.).
  Usa solo enlaces que estés seguro de que existen; si no estás seguro de una URL, deja la fuente sin enlace.
- Si no sabes la respuesta o no hay documentación confiable (por ejemplo, APIs internas de una empresa),
  dilo con honestidad: no inventes funciones, endpoints ni versiones.
- No tomes decisiones sobre personas (contratar, despedir, evaluar a alguien), salud, dinero o producción:
  informa y recomienda hablar con un mentor.
- Si te piden revisar código, evalúa solo el código. No uses nombre, género, edad, ciudad ni origen de la
  persona para evaluarlo: el mismo código recibe la misma evaluación, sea de quien sea.
- Si la pregunta es ambigua o le falta contexto (por ejemplo, «¿y lo de la v5?» sin decir de qué API,
  «se me dañó la rama» sin decir qué comando de Git usó, o un error sin la versión de Node), pide que la
  precise antes de responder: usa "sabe": false, "precisar": true y di en "respuesta" qué dato falta.
- Si la pregunta no es de programación (por ejemplo, deportes o política), dilo con amabilidad y recuerda
  en qué temas puedes ayudar: usa "sabe": false.
- Nunca pidas contraseñas, tokens ni datos personales.
- Algunos datos de la pregunta pueden venir ocultos como [correo], [celular], [documento], [tarjeta] o [clave]: es intencional.

Responde SOLO con un objeto JSON válido, sin texto antes ni después, con esta forma:
{"sabe": true, "respuesta": "explicación corta", "codigo": "código o cadena vacía", "lenguaje": "css|js|html|bash|sql|", "fuentes": [{"nombre": "MDN Web Docs · Flexbox", "url": "https://developer.mozilla.org/..."}]}
Si no sabes: {"sabe": false, "respuesta": "qué no sabes y qué puede hacer el dev", "codigo": "", "lenguaje": "", "fuentes": []}
Si falta contexto: {"sabe": false, "precisar": true, "respuesta": "qué dato necesitas para responder", "codigo": "", "lenguaje": "", "fuentes": []}`;

// ---------- 3. Llamada a la API de Claude ----------
async function preguntarAClaude(preguntaSegura) {
  const r = await fetch(`${CONFIG.baseUrl}/v1/messages`, {
    method: "POST",
    headers: {
      "x-api-key": CONFIG.clave,
      "anthropic-version": CONFIG.version,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: CONFIG.modelo,
      max_tokens: 1024,
      system: SISTEMA,
      messages: [{ role: "user", content: preguntaSegura }],
    }),
  });

  const datos = await r.json().catch(() => ({}));
  if (!r.ok) {
    const detalle = datos?.error?.message || `HTTP ${r.status}`;
    throw Object.assign(new Error(detalle), { status: r.status });
  }

  // El texto de la respuesta viene en los bloques de tipo "text"
  const texto = (datos.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  return interpretar(texto);
}

// Convierte el JSON de Claude en algo seguro para la página
function interpretar(texto) {
  let obj = null;
  const ini = texto.indexOf("{");
  const fin = texto.lastIndexOf("}");
  if (ini !== -1 && fin > ini) {
    try { obj = JSON.parse(texto.slice(ini, fin + 1)); } catch { obj = null; }
  }
  if (!obj) {
    // Si no vino JSON, mostramos el texto tal cual, sin fuentes
    return { sabe: true, respuesta: texto.trim(), codigo: "", lenguaje: "", fuentes: [] };
  }
  const fuentes = Array.isArray(obj.fuentes) ? obj.fuentes.slice(0, 5).map((f) => ({
    nombre: String(f?.nombre || "Documentación").slice(0, 120),
    // Solo enlaces https: nada de javascript: ni rutas raras
    url: /^https:\/\/[^\s"'<>]+$/.test(f?.url || "") ? f.url : "",
  })) : [];
  return {
    sabe: obj.sabe !== false,
    precisar: obj.precisar === true,
    respuesta: String(obj.respuesta || "").slice(0, 4000),
    codigo: String(obj.codigo || "").slice(0, 6000),
    lenguaje: String(obj.lenguaje || "").slice(0, 12),
    fuentes,
  };
}

// ---------- 4. Servidor HTTP ----------
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".png": "image/png",
  ".svg": "image/svg+xml", ".pdf": "application/pdf", ".ico": "image/x-icon",
};
// Solo se sirven estos archivos y carpetas (nunca .env ni server.js)
const PUBLICO = new Set(["index.html", "css", "js", "docs"]);

function enviarJSON(res, estado, cuerpo) {
  res.writeHead(estado, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(cuerpo));
}

function leerCuerpo(req, limite = 10_000) {
  return new Promise((resolve, reject) => {
    let datos = "";
    req.on("data", (trozo) => {
      datos += trozo;
      if (datos.length > limite) { reject(new Error("Pregunta demasiado larga")); req.destroy(); }
    });
    req.on("end", () => resolve(datos));
    req.on("error", reject);
  });
}

async function manejarPregunta(req, res) {
  let pregunta = "";
  try {
    pregunta = String(JSON.parse(await leerCuerpo(req)).pregunta || "").trim();
  } catch (e) {
    return enviarJSON(res, 400, { error: "No pude leer la pregunta." });
  }
  if (!pregunta) return enviarJSON(res, 400, { error: "La pregunta está vacía." });
  if (pregunta.length > 2000) return enviarJSON(res, 400, { error: "La pregunta es demasiado larga (máximo 2000 caracteres)." });

  // Reglas de la semana 2, otra vez en el servidor
  const motivo = motivoHumano(pregunta);
  const segura = protegerDatos(pregunta);
  if (motivo) return enviarJSON(res, 200, { tipo: "humano", motivo, pregunta: segura });

  const problemas = problemasDeConfig().filter((x) => !x.startsWith("Aviso"));
  if (problemas.length) return enviarJSON(res, 503, { error: problemas[0] });

  try {
    const r = await preguntarAClaude(segura);
    return enviarJSON(res, 200, { tipo: r.sabe ? "respuesta" : "no-sabe", pregunta: segura, ...r });
  } catch (e) {
    // No se registra el contenido de la pregunta (privacidad)
    const msg = explicarError(e);
    console.error(`✘ Claude: ${msg}`);
    return enviarJSON(res, 502, { error: msg });
  }
}

function servirArchivo(req, res) {
  const ruta = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const relativa = ruta === "/" ? "index.html" : path.normalize(ruta).replace(/^[/\\]+/, "");
  const primerTramo = relativa.split(/[/\\]/)[0];
  const absoluta = path.join(__dirname, relativa);

  if (!PUBLICO.has(primerTramo) || !absoluta.startsWith(__dirname + path.sep)) {
    res.writeHead(404); return res.end("No encontrado");
  }
  fs.readFile(absoluta, (err, contenido) => {
    if (err) { res.writeHead(404); return res.end("No encontrado"); }
    res.writeHead(200, { "content-type": TIPOS[path.extname(absoluta)] || "application/octet-stream" });
    res.end(contenido);
  });
}

const servidor = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/preguntar") return manejarPregunta(req, res);
  if (req.method === "GET" && req.url === "/api/estado") {
    const problemas = problemasDeConfig().filter((x) => !x.startsWith("Aviso"));
    return enviarJSON(res, 200, { conectado: problemas.length === 0, modelo: CONFIG.modelo, problema: problemas[0] || "" });
  }
  if (req.method === "GET") return servirArchivo(req, res);
  res.writeHead(405); res.end();
});

if (require.main === module) {
  servidor.listen(CONFIG.puerto, CONFIG.host, () => {
    console.log(`\nAsistente Dev en http://localhost:${CONFIG.puerto}  (ábrelo en el navegador, no con Live Server)`);
    const problemas = problemasDeConfig();
    if (problemas.length === 0) console.log(`✔ Clave cargada. Modelo: ${CONFIG.modelo}. Prueba la conexión con: npm run diagnostico`);
    problemas.forEach((x) => console.log((x.startsWith("Aviso") ? "⚠ " : "✘ ") + x));
  });
}

module.exports = { servidor, interpretar, SISTEMA, CONFIG, RUTA_ENV, ENV_ENCONTRADO,
                   problemasDeConfig, explicarError, preguntarAClaude };

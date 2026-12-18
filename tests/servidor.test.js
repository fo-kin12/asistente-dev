// Pruebas del servidor: interpretar() y rutas, SIN clave de API.
// Ejecutar con:  node tests/servidor.test.js   (o npm test)
// Arranca el servidor en un puerto libre, sin llamar nunca a Claude.
const assert = require("node:assert/strict");

// Sin clave: ninguna prueba puede llegar a la API real.
// Se ignora tu .env y, por si acaso, la API apunta a un puerto cerrado.
process.env.ASISTENTE_IGNORAR_ENV = "1";
process.env.ANTHROPIC_API_KEY = "";
process.env.ANTHROPIC_BASE_URL = "http://127.0.0.1:9";
const { servidor, interpretar } = require("../server.js");

let ok = 0;
const pendientes = [];
function prueba(nombre, fn) { pendientes.push([nombre, fn]); }

// ---------- interpretar(): lo que devuelve Claude se limpia ----------
prueba("interpretar descarta enlaces javascript: y acepta https://", () => {
  const r = interpretar(JSON.stringify({
    sabe: true, respuesta: "ok", codigo: "", lenguaje: "",
    fuentes: [
      { nombre: "MDN Web Docs · Flexbox", url: "https://developer.mozilla.org/es/docs/Web/CSS/CSS_flexible_box_layout" },
      { nombre: "Malo", url: "javascript:alert(1)" },
    ],
  }));
  assert.equal(r.fuentes[0].url, "https://developer.mozilla.org/es/docs/Web/CSS/CSS_flexible_box_layout");
  assert.equal(r.fuentes[1].url, "");
});
prueba("interpretar recorta tamaños y número de fuentes", () => {
  const r = interpretar(JSON.stringify({
    sabe: true, respuesta: "a".repeat(9000), codigo: "b".repeat(9000), lenguaje: "javascript-largo",
    fuentes: Array.from({ length: 9 }, (_, i) => ({ nombre: "F" + i, url: "https://example.com/" + i })),
  }));
  assert.equal(r.respuesta.length, 4000);
  assert.equal(r.codigo.length, 6000);
  assert.equal(r.lenguaje.length, 12);
  assert.equal(r.fuentes.length, 5);
});
prueba("interpretar acepta texto sin JSON (sin fuentes)", () => {
  const r = interpretar("Usa display: flex en el contenedor.");
  assert.equal(r.sabe, true);
  assert.equal(r.respuesta, "Usa display: flex en el contenedor.");
  assert.deepEqual(r.fuentes, []);
});
prueba("interpretar lee el JSON aunque venga dentro de ```json", () => {
  const r = interpretar('```json\n{"sabe": false, "precisar": true, "respuesta": "¿De qué API hablas?", "fuentes": []}\n```');
  assert.equal(r.sabe, false);
  assert.equal(r.precisar, true);
});

// ---------- Rutas ----------
let base = "";
const pedir = (ruta, opciones) => fetch(base + ruta, opciones);
const preguntar = (pregunta) => pedir("/api/preguntar", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pregunta }),
});

prueba("Archivos privados no se sirven (404)", async () => {
  for (const ruta of ["/.env", "/server.js", "/package.json", "/tests/servidor.test.js"]) {
    assert.equal((await pedir(ruta)).status, 404, ruta);
  }
});
prueba("La página y los estilos sí se sirven", async () => {
  const r = await pedir("/");
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Asistente Dev/);
  assert.equal((await pedir("/css/styles.css")).status, 200);
});
prueba("Pregunta vacía → 400 con mensaje", async () => {
  const r = await preguntar("");
  assert.equal(r.status, 400);
  assert.equal((await r.json()).error, "La pregunta está vacía.");
});
prueba("Pregunta demasiado larga → 400", async () => {
  assert.equal((await preguntar("x".repeat(2001))).status, 400);
});
prueba("Tema delicado → tipo «humano» sin llamar al modelo", async () => {
  const d = await (await preguntar("¿Debería despedir a este dev junior?")).json();
  assert.equal(d.tipo, "humano");
  assert.equal(d.motivo, "alto-impacto");
});
prueba("Credencial → «seguridad» y la clave ya oculta", async () => {
  const d = await (await preguntar("mira DB_PASSWORD=abc123 y ana@riwi.io")).json();
  assert.equal(d.tipo, "humano");
  assert.equal(d.motivo, "seguridad");
  assert.equal(d.pregunta, "mira DB_PASSWORD: [clave] y [correo]");
});
prueba("Sin clave, una pregunta normal da 503 con un mensaje claro", async () => {
  const r = await preguntar("¿Cómo centro un div con flexbox?");
  assert.equal(r.status, 503);
  assert.ok((await r.json()).error.length > 10);
});
prueba("/api/estado avisa que Claude no está configurado", async () => {
  const d = await (await pedir("/api/estado")).json();
  assert.equal(d.conectado, false);
});

(async () => {
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${servidor.address().port}`;
  for (const [nombre, fn] of pendientes) {
    try { await fn(); ok++; console.log("✔", nombre); }
    catch (e) { console.error("✘", nombre, "\n ", e.message); process.exitCode = 1; }
  }
  servidor.close();
  console.log(`\n${ok} pruebas del servidor superadas`);
})();

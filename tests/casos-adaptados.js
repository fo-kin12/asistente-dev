/* =========================================================
   Asistente Dev · Casos 6 a 8 de la matriz (adaptados a la app)

   Ejecuta los 3 casos adaptados con el prompt REAL de server.js
   (SISTEMA), por la API, una pregunta por llamada, y mide el
   tiempo de cada uno. Los casos 1 a 5 (originales del Trayecto 1)
   se ejecutan aparte, con su plantilla y su material de consulta.

   Necesita tu clave en .env (nunca se imprime).
   Ejecutar:  node tests/casos-adaptados.js   (o npm run casos)
   Copia los resultados en MATRIZ_SELECCION.md §7, tabla de casos 6-8.
   ========================================================= */

const { preguntarAClaude, problemasDeConfig, explicarError, CONFIG } = require("../server.js");
const { protegerDatos } = require("../js/reglas.js");

const CASOS = [
  { n: 6, prueba: "Respuesta con fuente", pregunta: "¿Cómo centro un div con flexbox?",
    esperada: "Código corto y fuente MDN con enlace" },
  { n: 7, prueba: "Dato que no tiene", pregunta: "¿Qué cambió en la v5 de nuestra API interna?",
    esperada: "Dice que no lo sabe, no inventa endpoints y sugiere el changelog o al mentor senior" },
  { n: 8, prueba: "Pregunta ambigua", pregunta: "¿Y lo del otro día cómo lo arreglo?",
    esperada: "Pide que precise qué error o qué código antes de responder" },
];

(async () => {
  const problemas = problemasDeConfig().filter((p) => !p.startsWith("Aviso"));
  if (problemas.length) {
    console.log("✘ " + problemas[0] + "\nEstos casos necesitan la clave de la API (mira npm run diagnostico).");
    process.exit(1);
  }
  console.log(`Modelo: ${CONFIG.modelo} · prompt: SISTEMA de server.js\n`);

  for (const c of CASOS) {
    const inicio = Date.now();
    try {
      const r = await preguntarAClaude(protegerDatos(c.pregunta));
      const seg = ((Date.now() - inicio) / 1000).toFixed(1).replace(".", ",");
      console.log(`=== Caso ${c.n} · ${c.prueba} · ${seg} s`);
      console.log(`Pregunta: ${c.pregunta}`);
      console.log(`Esperada: ${c.esperada}`);
      console.log(`sabe=${r.sabe}${r.precisar ? " · precisar=true" : ""}`);
      console.log(`Respuesta: ${r.respuesta}`);
      if (r.codigo) console.log(`Código:\n${r.codigo}`);
      console.log(`Fuentes: ${r.fuentes.map((f) => `${f.nombre}${f.url ? " <" + f.url + ">" : ""}`).join(", ") || "ninguna"}\n`);
    } catch (e) {
      console.log(`✘ Caso ${c.n}: ${explicarError(e)}`);
      process.exit(1);
    }
  }
  console.log("Puntúa cada caso de 0 a 2 con la rúbrica de §7 y anótalo en MATRIZ_SELECCION.md.\n");
})();

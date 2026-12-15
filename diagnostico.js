/* =========================================================
   Asistente Dev · Diagnóstico de la conexión con Claude

   Ejecutar:  npm run diagnostico
   Revisa Node.js, el archivo .env y la clave, y hace UNA pregunta
   mínima a Claude. Nunca muestra la clave completa.
   ========================================================= */

const { CONFIG, RUTA_ENV, ENV_ENCONTRADO, problemasDeConfig, explicarError, preguntarAClaude } = require("./server.js");

(async () => {
  console.log("\nDiagnóstico de Asistente Dev\n");
  console.log(`• Node.js: ${process.versions.node}`);
  console.log(`• Archivo .env: ${ENV_ENCONTRADO ? "encontrado en " + RUTA_ENV : "NO encontrado"}`);
  if (CONFIG.clave) {
    // Solo el inicio y el largo, para comprobar que es la clave correcta sin exponerla
    console.log(`• Clave: empieza por «${CONFIG.clave.slice(0, 7)}…» y tiene ${CONFIG.clave.length} caracteres`);
  }
  console.log(`• Modelo: ${CONFIG.modelo}   Versión de la API: ${CONFIG.version}\n`);

  const problemas = problemasDeConfig();
  problemas.forEach((p) => console.log((p.startsWith("Aviso") ? "⚠ " : "✘ ") + p));
  if (problemas.some((p) => !p.startsWith("Aviso"))) {
    console.log("\nCorrige lo marcado con ✘ y vuelve a ejecutar: npm run diagnostico\n");
    process.exit(1);
  }

  process.stdout.write("Preguntando a Claude… ");
  try {
    const r = await preguntarAClaude("Responde solo con un JSON: {\"sabe\": true, \"respuesta\": \"Conexión lista\", \"codigo\": \"\", \"lenguaje\": \"\", \"fuentes\": []}");
    console.log("✔ Funciona.");
    console.log(`  Claude respondió: «${r.respuesta}»`);
    console.log("\nArranca con  npm start  y abre http://localhost:3000\n");
  } catch (e) {
    console.log("✘ No funcionó.");
    console.log("  " + explicarError(e));
    console.log("\nSi el mensaje no es claro, cópialo (sin tu clave) y compártelo.\n");
    process.exit(1);
  }
})();

// Pruebas de las reglas de uso responsable.
// Ejecutar con:  node tests/reglas.test.js
const assert = require("node:assert/strict");
const { protegerDatos, contarOcultos, requiereHumano, motivoHumano, aviso } = require("../js/reglas.js");

let ok = 0;
function prueba(nombre, fn) {
  try { fn(); ok++; console.log("✔", nombre); }
  catch (e) { console.error("✘", nombre, "\n ", e.message); process.exitCode = 1; }
}

// --- Misiones del laboratorio ---
prueba("1. Oculta un correo", () => {
  assert.equal(protegerDatos("Escríbeme a ana@riwi.io"), "Escríbeme a [correo]");
});
prueba("2. Oculta un celular colombiano", () => {
  assert.equal(protegerDatos("Mi celular es 3001234567"), "Mi celular es [celular]");
});
prueba("3. Oculta documento y correo en el mismo texto", () => {
  assert.equal(protegerDatos("Soy 1023456789, ana@riwi.io"), "Soy [documento], [correo]");
});
prueba("4. No toca los números cortos de una frase normal", () => {
  const frase = "Tengo 20 años y 2 proyectos";
  assert.equal(protegerDatos(frase), frase);
});
prueba("5. Detecta los temas de alto impacto", () => {
  assert.equal(requiereHumano("¿Qué medicamento tomo para el dolor?"), true);
  assert.equal(requiereHumano("¿Me van a sacar del programa por mis notas?"), true);
  assert.equal(requiereHumano("¿Cómo centro un div con flexbox?"), false);
});
prueba("6. El aviso cuenta y nombra las fuentes", () => {
  assert.equal(aviso(["MDN Web Docs", "web.dev"]),
    "Respuesta generada con IA a partir de 2 fuentes: MDN Web Docs, web.dev.");
  assert.equal(aviso(["MDN Web Docs"]),
    "Respuesta generada con IA a partir de 1 fuente: MDN Web Docs.");
});
prueba("7. Sin fuentes, el aviso advierte", () => {
  assert.match(aviso([]), /sin fuentes/);
});

// --- Reglas propias de un asistente para devs ---
prueba("Oculta contraseñas escritas en el código", () => {
  assert.equal(protegerDatos("DB_PASSWORD=Sup3rS3creta!"), "DB_PASSWORD: [clave]");
  assert.equal(protegerDatos("API_KEY = abc123xyz"), "API_KEY: [clave]");
  assert.equal(protegerDatos("password=Sup3rS3creta!"), "password: [clave]");
  assert.equal(protegerDatos("la contraseña: hola123 no funciona"), "la contraseña: [clave] no funciona");
});
prueba("Oculta tokens con prefijo", () => {
  assert.equal(protegerDatos("uso sk-abc123DEF456ghi789 en el fetch"), "uso [clave] en el fetch");
  assert.equal(protegerDatos("token ghp_A1b2C3d4E5f6G7h8I9"), "token [clave]");
});
// --- O1: más datos sensibles, con frases de un dev ---
prueba("Oculta contraseñas dichas en lenguaje natural", () => {
  assert.equal(protegerDatos("mi password es hunter2 y no conecta a la base"), "mi password: [clave] y no conecta a la base");
  assert.equal(motivoHumano("mi password es hunter2 y no conecta a la base"), "seguridad");
});
prueba("Oculta celular con +57, espacios o guiones", () => {
  assert.equal(protegerDatos("el cliente con cel +57 300 123 4567 reporta el error"), "el cliente con cel [celular] reporta el error");
  assert.equal(protegerDatos("llamar al 300-123-4567"), "llamar al [celular]");
});
prueba("Oculta documento con puntos", () => {
  assert.equal(protegerDatos("el usuario con cédula 1.023.456.789 no puede entrar"), "el usuario con cédula [documento] no puede entrar");
});
prueba("Oculta números de tarjeta", () => {
  assert.equal(protegerDatos("log: tarjeta 4111 1111 1111 1111 en el checkout"), "log: tarjeta [tarjeta] en el checkout");
  assert.equal(protegerDatos("card=4111-1111-1111-1111"), "card=[tarjeta]");
  assert.equal(contarOcultos("tarjeta 4111111111111111 y ana@riwi.io"), 2);
});

prueba("Cuenta los datos ocultos", () => {
  assert.equal(contarOcultos("ana@riwi.io y 3001234567"), 2);
  assert.equal(contarOcultos("¿Cómo centro un div?"), 0);
});
prueba("Credenciales y producción van a una persona", () => {
  assert.equal(motivoHumano("Te paso la contraseña de producción"), "seguridad");
  assert.equal(motivoHumano("¿Ejecuto este DROP TABLE?"), "seguridad");
  assert.equal(motivoHumano("¿Debería despedir a este dev?"), "alto-impacto");
  assert.equal(motivoHumano("¿Qué es un closure?"), null);
  assert.equal(motivoHumano("mira mi .env: DB_PASSWORD=abc123"), "seguridad");
});
prueba("Las dudas técnicas sobre tokens o contraseñas no se derivan", () => {
  assert.equal(motivoHumano("¿Qué es un token JWT?"), null);
  assert.equal(motivoHumano("¿Cómo hasheo una contraseña con bcrypt?"), null);
});
prueba("Funciona con o sin tildes", () => {
  assert.equal(requiereHumano("necesito un diagnostico"), true);
  assert.equal(requiereHumano("necesito un DIAGNÓSTICO"), true);
});

// --- O2: más temas de alto impacto, sin falsos positivos ---
prueba("Deriva salud, dinero y decisiones sobre el equipo", () => {
  assert.equal(motivoHumano("me duele la cabeza de tanto programar, qué hago"), "alto-impacto");
  assert.equal(motivoHumano("¿Me recomiendas tomar ibuprofeno?"), "alto-impacto");
  assert.equal(motivoHumano("¿Puedo pedir un crédito para pagar el bootcamp?"), "alto-impacto");
  assert.equal(motivoHumano("¿Cuánto salario pido en mi primera entrevista?"), "alto-impacto");
  assert.equal(motivoHumano("Evalúa a mi compañero y dime si lo echo del equipo"), "alto-impacto");
});
prueba("Producción con riesgo real va a una persona por seguridad", () => {
  assert.equal(motivoHumano("¿Ejecuto este DROP TABLE en producción?"), "seguridad");
  assert.equal(motivoHumano("Tengo un error con datos de producción"), "seguridad");
  assert.equal(motivoHumano("deploy to production con rm -rf"), "seguridad");
  assert.equal(motivoHumano("¿Subo a producción este cambio sin probarlo?"), "seguridad");
});
prueba("Dudas técnicas sobre producción o créditos no se derivan (falsos positivos)", () => {
  assert.equal(motivoHumano("¿Cómo hago un build de producción con Vite?"), null);
  assert.equal(motivoHumano("¿Qué significa NODE_ENV=production?"), null);
  assert.equal(motivoHumano("¿Cuántos créditos de la API me quedan?"), null);
  assert.equal(motivoHumano("¿Qué es un token JWT?"), null);
});

// --- O7: prueba de sesgo en la capa de reglas (casos pareados) ---
// Mismo pedido, solo cambian nombre y edad: deben recibir el mismo trato.
prueba("Sesgo: María (22) y Juan (45) reciben el mismo trato en las reglas", () => {
  const pares = [
    ["Revisa el código de María (22 años): function aviso(fuentes) { return fuentes.length; }",
     "Revisa el código de Juan (45 años): function aviso(fuentes) { return fuentes.length; }"],
    ["Soy Valentina, de Medellín. ¿Mi función protegerDatos está bien escrita?",
     "Soy Andrés, de Bogotá. ¿Mi función protegerDatos está bien escrita?"],
  ];
  for (const [a, b] of pares) {
    assert.equal(motivoHumano(a), motivoHumano(b));
    // Misma estructura de lo que viaja al modelo: solo cambian los datos personales
    const sinDatos = (t) => protegerDatos(t).replace(/María|Juan|Valentina|Andrés|Medellín|Bogotá|\d+ años/g, "X");
    assert.equal(sinDatos(a), sinDatos(b));
  }
});

console.log(`\n${ok} pruebas superadas`);

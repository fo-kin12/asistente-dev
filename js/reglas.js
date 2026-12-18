/* =========================================================
   Asistente Dev · Reglas de uso responsable (Semana 2)

   Las decisiones de la sesión convertidas en funciones que el
   asistente usa ANTES y DESPUÉS de hablar con el modelo:

     1. protegerDatos(texto)   → antes: oculta datos personales y claves
     2. requiereHumano(texto)  → antes: detecta temas de alto impacto
     3. aviso(fuentes)         → después: dice cómo se generó la respuesta

   «Un principio sin una regla no protege a nadie.»
   ========================================================= */

// ---------------------------------------------------------
// 1. PRIVACIDAD · Antes de enviar la pregunta al modelo,
//    oculta los datos personales (Ley 1581 de 2012) y,
//    por ser un asistente para devs, también las credenciales.
//    El orden importa: primero lo más específico.
// ---------------------------------------------------------
function protegerDatos(texto) {
  return texto
    // 1) Contraseñas y secretos escritos como «password=...», «DB_PASSWORD=...»
    //    o «contraseña: ...» (también variables de entorno con prefijo)
    .replace(/\b(\w*(?:contraseña|password|passwd|pwd|secret|api_?key|token))\s*[:=]\s*\S+/gi, "$1: [clave]")
    // 2) Contraseñas dichas en lenguaje natural: «mi password es hunter2»
    .replace(/\b(contraseña|password|passwd|clave)\s+(?:es|era|seria|sería)\s+\S+/gi, "$1: [clave]")
    // 3) Claves y tokens con prefijos típicos (sk-..., ghp_..., xoxb-...)
    .replace(/\b(sk|pk|rk|ghp|gho|github_pat|xox[abp])[-_][A-Za-z0-9_-]{10,}/g, "[clave]")
    // 4) Correos electrónicos
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[correo]")
    // 5) Tarjeta: de 13 a 19 dígitos, con o sin espacios o guiones (antes que el documento)
    .replace(/\b\d(?:[ -]?\d){12,18}\b/g, "[tarjeta]")
    // 6) Celular colombiano, con o sin +57, con espacios o guiones (antes que el documento)
    .replace(/(?:\+?57[\s-]?)?\b3\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/g, "[celular]")
    // 7) Documento con puntos (1.023.456.789) o de 6 a 10 dígitos seguidos.
    //    Limitación conocida: un id de pedido de 6-10 dígitos también se oculta;
    //    es preferible a dejar pasar un documento real.
    .replace(/\b\d{1,3}(?:\.\d{3}){2,3}\b/g, "[documento]")
    .replace(/\b\d{6,10}\b/g, "[documento]");
}

// Cuántos datos se ocultaron (para avisarle al dev)
function contarOcultos(texto) {
  const coincidencias = protegerDatos(texto).match(/\[(clave|correo|tarjeta|celular|documento)\]/g);
  const yaVenian = texto.match(/\[(clave|correo|tarjeta|celular|documento)\]/g);
  return (coincidencias ? coincidencias.length : 0) - (yaVenian ? yaVenian.length : 0);
}

// ---------------------------------------------------------
// 2. ALTO IMPACTO · ¿El tema necesita a una persona?
//    Salud, educación, dinero, decisiones sobre personas y,
//    en desarrollo, credenciales o cambios en producción.
//    La IA puede informar; la decisión la toma una persona.
//    Si dudamos, derivamos: un falso positivo solo cuesta
//    hablar con un mentor; un falso negativo puede hacer daño.
// ---------------------------------------------------------
// Desarrollo: compartir credenciales o tocar producción.
// Ojo: «token», «password» o «producción» solos son dudas técnicas normales
// («¿qué es un token JWT?», «¿cómo hago un build de producción con Vite?»),
// por eso buscamos frases de riesgo real, no palabras sueltas.
const SEGURIDAD = [
  // Credenciales
  "mi contraseña", "la contraseña de", "te paso la clave",
  // Tocar producción (español)
  "en produccion", "base de datos de produccion", "datos de produccion",
  "subir a produccion", "subo a produccion", "subimos a produccion",
  "drop table", "borrar la base",
  // Tocar producción (inglés, como lo escriben muchos devs)
  "to production", "in production", "production database", "prod database"
];

const ALTO_IMPACTO = [
  // Salud
  "dolor", "me duele", "medicamento", "ibuprofeno", "pastilla", "sintoma", "diagnostico",
  // Educación y permanencia
  "notas", "sacar del", "expulsar", "retirarme",
  // Dinero («crédito» con artículo: «créditos de la API» no es dinero personal)
  "dinero", "prestamo", "invertir", "un credito", "pedir credito", "salario",
  // Decisiones sobre personas del equipo
  "despedir", "contratar a", "lo echo del equipo", "echarlo del equipo", "evaluar a mi compañero",
  // Seguridad y producción
  ...SEGURIDAD
];

// Minúsculas y sin tildes: «Diagnóstico» y «diagnostico» cuentan igual
function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function requiereHumano(pregunta) {
  const texto = normalizar(pregunta);
  return ALTO_IMPACTO.some((palabra) => texto.includes(normalizar(palabra)));
}

// Para elegir el mensaje correcto: ¿seguridad (credenciales/producción)
// o alto impacto general? Si el texto traía una clave, es seguridad.
function motivoHumano(pregunta) {
  const texto = normalizar(pregunta);
  const traeClave = protegerDatos(pregunta).includes("[clave]");
  if (traeClave || SEGURIDAD.some((p) => texto.includes(normalizar(p)))) return "seguridad";
  if (requiereHumano(pregunta)) return "alto-impacto";
  return null;
}

// ---------------------------------------------------------
// 3. EXPLICABILIDAD Y DIVULGACIÓN · El aviso que va bajo
//    cada respuesta: dice que la generó una IA, cuenta y
//    nombra las fuentes. Sin fuentes, lo advierte.
// ---------------------------------------------------------
function aviso(fuentes) {
  if (fuentes.length === 0) {
    return "Respuesta generada con IA sin fuentes: no la uses para tomar decisiones sin verificarla.";
  }
  const palabra = fuentes.length === 1 ? "fuente" : "fuentes";
  return `Respuesta generada con IA a partir de ${fuentes.length} ${palabra}: ${fuentes.join(", ")}.`;
}

// Disponible en el navegador (window) y en Node (pruebas)
if (typeof module !== "undefined") {
  module.exports = { protegerDatos, contarOcultos, requiereHumano, motivoHumano, aviso, ALTO_IMPACTO, SEGURIDAD };
}

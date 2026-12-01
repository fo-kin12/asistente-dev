// Asistente Dev · Matriz de selección de proveedor (Semana 3)
// Puntajes de 1 a 5. En costo y latencia: 5 = más barato y más rápido.
// Ejecutar: npm run matriz   (o: node js/matriz.js)

const opciones = [
  {
    id: "A",
    nombre: "Comercial por API directa (Claude, el actual)",
    calidad: 4,
    costo: 3,
    privacidad: 4,
    latencia: 5,
  },
  {
    id: "B",
    nombre: "Modelo abierto en servidor propio",
    calidad: 3,
    costo: 3,
    privacidad: 5,
    latencia: 3,
  },
  {
    id: "C",
    nombre: "Modelo abierto vía intermediario (con ZDR)",
    calidad: 4,
    costo: 4,
    privacidad: 3,
    latencia: 3,
  },
];

// Pesos de nuestro caso (suman 1): los devs pegan código y logs -> privacidad pesa como calidad
const pesos = { calidad: 0.35, costo: 0.15, privacidad: 0.35, latencia: 0.15 };

// Mínimo de privacidad: ningún dato sensible puede salir sin control
const PRIVACIDAD_MINIMA = 4;

// Escenarios del análisis de sensibilidad (cada uno suma 1)
const escenarios = {
  "Base (nuestro caso)": pesos,
  "Planeador del lab": { calidad: 0.4, costo: 0.2, privacidad: 0.3, latencia: 0.1 },
  "Prioridad calidad": { calidad: 0.6, costo: 0.1, privacidad: 0.2, latencia: 0.1 },
  "Prioridad costo": { calidad: 0.3, costo: 0.4, privacidad: 0.1, latencia: 0.2 },
  "Código propietario de empresa": { calidad: 0.2, costo: 0.1, privacidad: 0.6, latencia: 0.1 },
};

const redondear = (x) => Math.round(x * 100) / 100;

const sumaPesos = (p) => redondear(p.calidad + p.costo + p.privacidad + p.latencia);

// 1. Suma de puntaje × peso, con 2 decimales
function puntaje(o, p) {
  return redondear(
    o.calidad * p.calidad +
      o.costo * p.costo +
      o.privacidad * p.privacidad +
      o.latencia * p.latencia
  );
}

// 2. Nombres del mayor al menor puntaje, sin modificar "opciones"
function ranking(opciones, p) {
  return [...opciones]
    .sort((a, b) => puntaje(b, p) - puntaje(a, p))
    .map((o) => o.nombre);
}

// 3. La de mayor puntaje entre las que cumplen el mínimo de privacidad, o null
function elegir(opciones, p, minimo) {
  const validas = opciones.filter((o) => o.privacidad >= minimo);
  if (validas.length === 0) return null;
  return ranking(validas, p)[0];
}

if (require.main === module) {
  for (const [nombre, p] of Object.entries(escenarios)) {
    if (sumaPesos(p) !== 1) throw new Error(`Los pesos de "${nombre}" no suman 1`);
    console.log(`\n## ${nombre}  ${JSON.stringify(p)}`);
    for (const o of opciones) console.log(`  ${o.id}. ${o.nombre}: ${puntaje(o, p).toFixed(2)}`);
    console.log(`  Ranking: ${ranking(opciones, p).join(" > ")}`);
    console.log(`  Elegida (privacidad >= ${PRIVACIDAD_MINIMA}): ${elegir(opciones, p, PRIVACIDAD_MINIMA)}`);
  }
}

module.exports = { opciones, pesos, escenarios, PRIVACIDAD_MINIMA, puntaje, ranking, elegir };

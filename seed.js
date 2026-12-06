const db = require("./db");

// Cambia estas coordenadas por las del lugar donde harás la demo (RN-04)
const LAT_SEDE = 19.4326;
const LNG_SEDE = -99.1332;

const evento = {
  idEvento: "EVT-001",
  nombreEvento: "Congreso de Tecnología 2026",
  fecha: "2026-12-10",
  sede: "Centro de Convenciones",
  salas: [
    {
      idSala: "SALA-AUD",
      nombreSala: "Auditorio Principal",
      cupoMaximo: 200,
      aforoActual: 0,
    },
    {
      idSala: "SALA-TA",
      nombreSala: "Taller A (demo RN-02)",
      cupoMaximo: 3,
      aforoActual: 0,
    }, // se llena rápido
    {
      idSala: "SALA-VIP",
      nombreSala: "Sala VIP",
      cupoMaximo: 20,
      aforoActual: 0,
    },
  ],
  puertasAcceso: [
    {
      idPuerta: "P-MUELLE",
      nombrePuerta: "Muelle de carga exterior",
      latitudRef: LAT_SEDE,
      longitudRef: LNG_SEDE,
      esInteriorSinGPS: false,
    },
    {
      idPuerta: "P-PRINCIPAL",
      nombrePuerta: "Acceso principal",
      latitudRef: LAT_SEDE + 0.0003,
      longitudRef: LNG_SEDE,
      esInteriorSinGPS: false,
    },
    {
      idPuerta: "P-SOTANO",
      nombrePuerta: "Muelle subterráneo (Plan B manual)",
      latitudRef: LAT_SEDE,
      longitudRef: LNG_SEDE,
      esInteriorSinGPS: true,
    },
  ],
};

const nombres = [
  ["Ana López", "general"],
  ["Luis Martínez", "general"],
  ["Carla Ruiz", "vip"],
  ["Pedro Gómez", "general"],
  ["Sofía Herrera", "ponente"],
  ["Diego Torres", "general"],
  ["Valeria Díaz", "vip"],
  ["Mario Castro", "general"],
  ["Elena Vargas", "general"],
  ["Jorge Ramírez", "ponente"],
];
// Los asistentes 3 y 7 no traen foto, para demostrar RN-03
const asistentes = nombres.map((n, i) => ({
  folioBoleto: "EL-" + String(i + 1).padStart(4, "0"),
  nombreCompleto: n[0],
  correo:
    n[0].toLowerCase().replace(/[^a-z]/g, ".") +
    "@correo.com",
  tipoPase: n[1],
  fotoCredencialBase64: "",
  yaIngreso: false,
}));

const proveedores = [
  {
    idProveedor: "PRV-01",
    empresa: "AudioTec",
    contacto: "Raúl Soto",
    recursoEntregado: "audiovisual",
    cantidadPactada: 10,
    horaPactada: "08:00",
  },
  {
    idProveedor: "PRV-02",
    empresa: "Mobiliario Express",
    contacto: "Laura Peña",
    recursoEntregado: "mobiliario",
    cantidadPactada: 50,
    horaPactada: "09:00",
  },
  {
    idProveedor: "PRV-03",
    empresa: "Coffee & Co",
    contacto: "Iván Mora",
    recursoEntregado: "catering",
    cantidadPactada: 30,
    horaPactada: "10:30",
  },
];

const cargar = db.transaction(() => {
  [
    "eventos",
    "asistentes",
    "proveedores",
    "accesos",
    "logistica",
  ].forEach((t) => db.prepare("DELETE FROM " + t).run()); // reinicia la demo

  db.prepare("INSERT INTO eventos VALUES (?, ?)").run(
    evento.idEvento,
    JSON.stringify(evento),
  );
  const insA = db.prepare(
    "INSERT INTO asistentes VALUES (?, ?)",
  );
  asistentes.forEach((a) =>
    insA.run(a.folioBoleto, JSON.stringify(a)),
  );
  const insP = db.prepare(
    "INSERT INTO proveedores VALUES (?, ?)",
  );
  proveedores.forEach((p) =>
    insP.run(p.idProveedor, JSON.stringify(p)),
  );
});

cargar();
console.log(
  "Seed listo: 1 evento, " +
    asistentes.length +
    " asistentes, " +
    proveedores.length +
    " proveedores.",
);

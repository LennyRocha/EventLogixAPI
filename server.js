const express = require("express");
const cors = require("cors");
const db = require("./db");

const hayDatos = db
  .prepare("SELECT COUNT(*) AS n FROM eventos")
  .get().n;
if (!hayDatos) require("./seed");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" })); // fotos en base64

// ---------- ApiResponse ----------
function ApiResponse(ok, data, error) {
  return {
    ok: ok,
    data: ok ? data : null,
    error: ok ? null : error,
    timestamp: new Date().toISOString(),
  };
}
function enviarOk(res, data) {
  res.json(ApiResponse(true, data, null));
}
function enviarError(res, status, codigo, mensaje) {
  res.status(status).json(
    ApiResponse(false, null, {
      codigo: codigo,
      mensaje: mensaje,
    }),
  );
}

function listar(tabla) {
  return db
    .prepare("SELECT datos FROM " + tabla)
    .all()
    .map((r) => JSON.parse(r.datos));
}

// ---------- Health Check ----------
app.get("/health", (req, res) => {
  enviarOk(res, { status: "OK" });
});

// ---------- Lecturas ----------
app.get("/api/eventos", (req, res) => {
  const conteo = {};
  db.prepare(
    "SELECT json_extract(datos,'$.idSala') AS sala, COUNT(*) AS n FROM accesos GROUP BY sala",
  )
    .all()
    .forEach((r) => {
      conteo[r.sala] = r.n;
    });
  const eventos = listar("eventos").map((ev) => {
    ev.salas.forEach((s) => {
      s.aforoActual = conteo[s.idSala] || 0;
    }); // RN-02
    return ev;
  });
  enviarOk(res, eventos);
});
app.get("/api/asistentes", (req, res) =>
  enviarOk(res, listar("asistentes")),
);
app.get("/api/proveedores", (req, res) =>
  enviarOk(res, listar("proveedores")),
);

// ---------- Sync de accesos (RN-01, RN-03, RN-07) ----------
app.post("/api/accesos", (req, res) => {
  if (!Array.isArray(req.body)) {
    return enviarError(
      res,
      400,
      "BAD_REQUEST",
      "Se esperaba un arreglo de registros",
    );
  }
  const porFolio = db.prepare(
    "SELECT 1 FROM accesos WHERE folioCheckIn = ?",
  );
  const porBoleto = db.prepare(
    "SELECT datos FROM accesos WHERE folioBoleto = ?",
  );
  const insertar = db.prepare(
    "INSERT INTO accesos VALUES (?, ?, ?)",
  );
  const altaAsistente = db.prepare(
    "INSERT OR IGNORE INTO asistentes VALUES (?, ?)",
  );
  const marcarIngreso = db.prepare(
    "UPDATE asistentes SET datos = json_set(datos, '$.yaIngreso', json('true')) WHERE folioBoleto = ?",
  );

  const procesar = db.transaction((lote) =>
    lote.map((reg) => {
      if (!reg.folioCheckIn || !reg.folioBoleto) {
        return {
          folio: reg.folioCheckIn || null,
          estatus: "pendiente",
          error: "registro incompleto",
        };
      }
      if (porFolio.get(reg.folioCheckIn)) {
        return {
          folio: reg.folioCheckIn,
          estatus: "sincronizado",
        }; // reenvío idempotente
      }
      const previo = porBoleto.get(reg.folioBoleto);
      if (previo) {
        return {
          folio: reg.folioCheckIn,
          estatus: "duplicado_bloqueado",
          horaPrevia: JSON.parse(previo.datos)
            .timestampIngreso,
        };
      }
      if (
        reg.metodoValidacion === "alta_sitio" &&
        reg.asistente
      ) {
        altaAsistente.run(
          reg.folioBoleto,
          JSON.stringify(
            Object.assign({}, reg.asistente, {
              folioBoleto: reg.folioBoleto,
              yaIngreso: false,
            }),
          ),
        );
      }
      insertar.run(
        reg.folioCheckIn,
        reg.folioBoleto,
        JSON.stringify(reg),
      );
      marcarIngreso.run(reg.folioBoleto);
      return {
        folio: reg.folioCheckIn,
        estatus: "sincronizado",
      };
    }),
  );

  enviarOk(res, procesar(req.body));
});

// ---------- Sync de logística y encuestas ----------
app.post("/api/logistica", (req, res) => {
  if (!Array.isArray(req.body)) {
    return enviarError(
      res,
      400,
      "BAD_REQUEST",
      "Se esperaba un arreglo de registros",
    );
  }
  const insertar = db.prepare(
    "INSERT OR IGNORE INTO logistica VALUES (?, ?)",
  );
  const procesar = db.transaction((lote) =>
    lote.map((reg) => {
      if (!reg.folioRegistro) {
        return {
          folio: null,
          estatus: "pendiente",
          error: "registro incompleto",
        };
      }
      insertar.run(reg.folioRegistro, JSON.stringify(reg));
      return {
        folio: reg.folioRegistro,
        estatus: "sincronizado",
      };
    }),
  );
  enviarOk(res, procesar(req.body));
});

// ---------- Métricas (Network First) ----------
app.get("/api/metricas", (req, res) => {
  const totalAccesos = db
    .prepare("SELECT COUNT(*) AS n FROM accesos")
    .get().n;
  const aforoPorSala = db
    .prepare(
      "SELECT json_extract(datos,'$.idSala') AS idSala, COUNT(*) AS total FROM accesos GROUP BY idSala",
    )
    .all();
  const encuestas = listar("logistica").filter(
    (r) => r.tipoRegistro === "encuesta_salida",
  );
  const promedio = encuestas.length
    ? encuestas.reduce(
        (s, e) => s + e.calificacionEstrellas,
        0,
      ) / encuestas.length
    : 0;
  enviarOk(res, {
    totalAccesos: totalAccesos,
    aforoPorSala: aforoPorSala,
    totalEncuestas: encuestas.length,
    promedioEstrellas: Math.round(promedio * 10) / 10,
  });
});

// ---------- Errores (JSON inválido, rutas inexistentes) ----------
app.use("/api", (req, res) =>
  enviarError(res, 404, "NOT_FOUND", "Ruta no encontrada"),
);
app.use((err, req, res, next) => {
  const status = err.status || 500;
  enviarError(
    res,
    status,
    status === 400 ? "BAD_REQUEST" : "SERVER_ERROR",
    err.message,
  );
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log("API en http://localhost:" + PORT),
);

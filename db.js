const { DatabaseSync } = require("node:sqlite");
const path = require("node:path");
const db = new DatabaseSync(path.join(__dirname, "eventlogix.db"));

// CONSERVA EL USO DE db.transaction() EN EL SEED Y EN EL SERVIDOR.
// SI ALGUNA ESCRITURA FALLA, SE DESHACE TODA LA OPERACIÓN.
db.transaction = function (operacion) {
  return function (...argumentos) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const resultado = operacion(...argumentos);
      db.exec("COMMIT");
      return resultado;
    } catch (error) {
      if (db.isTransaction) {
        db.exec("ROLLBACK");
      }
      throw error;
    }
  };
};

db.exec(`
CREATE TABLE IF NOT EXISTS eventos (idEvento TEXT PRIMARY KEY, datos TEXT);
CREATE TABLE IF NOT EXISTS asistentes (folioBoleto TEXT PRIMARY KEY, datos TEXT);
CREATE TABLE IF NOT EXISTS proveedores (idProveedor TEXT PRIMARY KEY, datos TEXT);
CREATE TABLE IF NOT EXISTS accesos (folioCheckIn TEXT PRIMARY KEY, folioBoleto TEXT, datos TEXT);
CREATE TABLE IF NOT EXISTS logistica (folioRegistro TEXT PRIMARY KEY, datos TEXT);
`);

module.exports = db;

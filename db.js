const Database = require("better-sqlite3");
const db = new Database("eventlogix.db");

db.exec(`
CREATE TABLE IF NOT EXISTS eventos (idEvento TEXT PRIMARY KEY, datos TEXT);
CREATE TABLE IF NOT EXISTS asistentes (folioBoleto TEXT PRIMARY KEY, datos TEXT);
CREATE TABLE IF NOT EXISTS proveedores (idProveedor TEXT PRIMARY KEY, datos TEXT);
CREATE TABLE IF NOT EXISTS accesos (folioCheckIn TEXT PRIMARY KEY, folioBoleto TEXT, datos TEXT);
CREATE TABLE IF NOT EXISTS logistica (folioRegistro TEXT PRIMARY KEY, datos TEXT);
`);

module.exports = db;

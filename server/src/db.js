const path = require("path");
const fs = require("fs");
const sqlite3 = require("sqlite3").verbose();

const DB_PATH = path.join(__dirname, "..", "library.sqlite");
const INIT_SQL = path.join(__dirname, "init.sql");

const db = new sqlite3.Database(DB_PATH);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function init() {
  const sql = fs.readFileSync(INIT_SQL, "utf8");
  await run("PRAGMA foreign_keys = ON;");
  // sqlite3 لا يدعم تنفيذ multiple statements بـ run مباشرة، لذلك:
  sql.split(";")
    .map(s => s.trim())
    .filter(Boolean)
    .forEach(stmt => db.run(stmt));
  console.log("✅ DB initialized:", DB_PATH);
}

if (require.main === module) {
  init().catch(console.error);
}

module.exports = { db, run, get, all };

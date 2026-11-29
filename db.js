const { Pool } = require("pg");

const pool = new Pool({
    user: "admin",
    host: "localhost",
    database: "wt_lab7",
    password: "5825",
    port: 5432
});

module.exports = pool;
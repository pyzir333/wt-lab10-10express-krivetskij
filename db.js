const { Pool } = require("pg");

let pool;

if (process.env.DATABASE_URL) {
    // Подключение к PostgreSQL на Render
    pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: {
            rejectUnauthorized: false
        }
    });
} else {
    // Локальное подключение к PostgreSQL
    pool = new Pool({
        user: "admin",
        host: "localhost",
        database: "wt_lab7",
        password: "5825",
        port: 5432
    });
}

module.exports = pool;
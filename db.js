"use strict";

const sql = require("mssql");
require("dotenv").config();

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    options: {
        encrypt: false,
        trustServerCertificate: true
    },
    connectionTimeout: 15000,
    requestTimeout: 15000,
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

async function getConnection() {
    try {
        const pool = await sql.connect(config);
        console.log("MSSQL connected");
        return pool;
    } catch (err) {
        console.error("MSSQL connection failed:", err.message);
        throw err;
    }
}

module.exports = {
    sql,
    config,
    getConnection
};
// node test-db.js로 .env 정보로 접속 확인용

"use strict";

require("dotenv").config();
const sql = require("mssql");

function safe(v) {
    return v === undefined || v === null ? "" : String(v);
}

const rawEnv = {
    user: safe(process.env.DB_USER),
    password: safe(process.env.DB_PASSWORD),
    server: safe(process.env.DB_SERVER),
    port: safe(process.env.DB_PORT),
    database: safe(process.env.DB_NAME),
};

const trimmedEnv = {
    user: rawEnv.user.trim(),
    password: rawEnv.password.trim(),
    server: rawEnv.server.trim(),
    port: rawEnv.port.trim(),
    database: rawEnv.database.trim(),
};

function printEnvInfo(title, envObj) {
    console.log("\n==========================");
    console.log(title);
    console.log("==========================");
    console.log(`DB_USER     = [${envObj.user}] / len=${envObj.user.length}`);
    console.log(`DB_PASSWORD = [${"*".repeat(envObj.password.length)}] / len=${envObj.password.length}`);
    console.log(`DB_SERVER   = [${envObj.server}] / len=${envObj.server.length}`);
    console.log(`DB_PORT     = [${envObj.port}] / len=${envObj.port.length}`);
    console.log(`DB_NAME     = [${envObj.database}] / len=${envObj.database.length}`);
}

function makeConfig(envObj, useDatabase = true) {
    const cfg = {
        user: envObj.user,
        password: envObj.password,
        server: envObj.server,
        port: Number(envObj.port),
        options: {
            encrypt: false,
            trustServerCertificate: true,
            enableArithAbort: true,
        },
        pool: {
            max: 1,
            min: 0,
            idleTimeoutMillis: 30000,
        },
        connectionTimeout: 15000,
        requestTimeout: 15000,
    };

    if (useDatabase && envObj.database) {
        cfg.database = envObj.database;
    }

    return cfg;
}

function printConfigInfo(title, cfg) {
    console.log("\n--------------------------");
    console.log(title);
    console.log("--------------------------");
    console.log("user     :", `[${cfg.user}]`);
    console.log("password :", `[${"*".repeat(String(cfg.password || "").length)}]`);
    console.log("server   :", `[${cfg.server}]`);
    console.log("port     :", cfg.port, `(type=${typeof cfg.port})`);
    console.log("database :", cfg.database ? `[${cfg.database}]` : "(not set)");
    console.log("encrypt  :", cfg.options.encrypt);
    console.log("trustCert:", cfg.options.trustServerCertificate);
}

async function testConnect(title, cfg, testQuery) {
    let pool = null;

    try {
        printConfigInfo(title, cfg);

        pool = new sql.ConnectionPool(cfg);

        pool.on("error", (err) => {
            console.error("\n[POOL ERROR EVENT]");
            console.error("name    :", err.name);
            console.error("message :", err.message);
            console.error("code    :", err.code);
        });

        console.log("connecting...");
        await pool.connect();
        console.log("DB 연결 성공");

        const result = await pool.request().query(testQuery);
        console.log("QUERY SUCCESS");
        console.log(result.recordset);
    } catch (err) {
        console.error("\nDB 연결 실패");
        console.error("name    :", err.name);
        console.error("message :", err.message);
        console.error("code    :", err.code);
        console.error("state   :", err.state);
        console.error("class   :", err.class);
        console.error("number  :", err.number);
        console.error("server  :", err.serverName);
        console.error("proc    :", err.procName);
        console.error("line    :", err.lineNumber);

        if (err.originalError) {
            console.error("\n[originalError]");
            console.error("name    :", err.originalError.name);
            console.error("message :", err.originalError.message);
            console.error("code    :", err.originalError.code);
        }

        if (err.precedingErrors && err.precedingErrors.length > 0) {
            console.error("\n[precedingErrors]");
            err.precedingErrors.forEach((e, i) => {
                console.error(`#${i + 1}`, e.message);
            });
        }
    } finally {
        try {
            if (pool) {
                await pool.close();
            }
        } catch (_) {
        }
    }
}

async function main() {
    printEnvInfo("RAW ENV", rawEnv);
    printEnvInfo("TRIMMED ENV", trimmedEnv);

    // 1) .env 원문 그대로 접속
    await testConnect(
        "TEST 1 - RAW ENV + DATABASE",
        makeConfig(rawEnv, true),
        "SELECT @@SERVERNAME AS ServerName, DB_NAME() AS CurrentDB, GETDATE() AS NowTime"
    );

    // 2) trim 적용해서 접속
    await testConnect(
        "TEST 2 - TRIMMED ENV + DATABASE",
        makeConfig(trimmedEnv, true),
        "SELECT @@SERVERNAME AS ServerName, DB_NAME() AS CurrentDB, GETDATE() AS NowTime"
    );

    // 3) database를 빼고 로그인만 먼저 확인
    await testConnect(
        "TEST 3 - TRIMMED ENV + NO DATABASE",
        makeConfig(trimmedEnv, false),
        "SELECT @@SERVERNAME AS ServerName, DB_NAME() AS CurrentDB, GETDATE() AS NowTime"
    );

    // 4) 여전히 안 되면 아래처럼 하드코딩으로 직접 확인
    // const hardcodedConfig = {
    //     user: "sa",
    //     password: "실제비밀번호",
    //     server: "192.168.0.1",
    //     port: 9033,
    //     database: "실제DB명",
    //     options: {
    //         encrypt: false,
    //         trustServerCertificate: true,
    //         enableArithAbort: true,
    //     },
    //     pool: {
    //         max: 1,
    //         min: 0,
    //         idleTimeoutMillis: 30000,
    //     },
    //     connectionTimeout: 15000,
    //     requestTimeout: 15000,
    // };
    //
    // await testConnect(
    //     "TEST 4 - HARDCODED CONFIG",
    //     hardcodedConfig,
    //     "SELECT @@SERVERNAME AS ServerName, DB_NAME() AS CurrentDB, GETDATE() AS NowTime"
    // );
}

main();
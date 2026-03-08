"use strict";

const express = require("express");
const bodyParser = require("body-parser");
const { getConnection } = require("./db");

const app = express();

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("views"));

app.post("/api/login", async (req, res) => {
    const { id, psword } = req.body;

    try {
        const pool = await getConnection();

        console.log(pool);
        console.log(id, psword);

        const result = await pool.request()
            .input("id", require("mssql").VarChar(20), id)
            .input("psword", require("mssql").VarChar(20), psword)
            .query(`
                SELECT StaffID, StaffName
                FROM GmsCdUser AS A WITH(NOLOCK) 
                WHERE StaffID = @id
                  AND StaffPassword = @psword
            `);

            console.log(result);

        if (result.recordset.length > 0) {
            res.json({
                success: true,
                user: result.recordset[0]
            });
        } else {
            res.json({
                success: false,
                message: "아이디 또는 비밀번호가 올바르지 않습니다."
            });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({
            success: false,
            message: "DB 연결 또는 조회 오류",
            error: err.message
        });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server Start : ${PORT}`);
});
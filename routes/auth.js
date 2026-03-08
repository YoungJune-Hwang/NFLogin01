"use strict";

const express = require("express");
const router = express.Router();

const { sql, pool, poolConnect } = require("../db");

router.post("/login", async (req, res) => {

    const { id, psword } = req.body;

    try {

        await poolConnect;

        const result = await pool.request()
            .input("id", sql.VarChar(20), id)
            .input("psword", sql.VarChar(20), psword)
            .query(`
                SELECT StaffID, StaffName
                FROM GmsCdUser AS A WITH(NOLOCK) 
                WHERE StaffID = @id
                AND StaffPassword = @psword
            `);

        if (result.recordset.length > 0) {

            res.json({
                success: true,
                user: result.recordset[0]
            });

        } else {

            res.json({
                success: false,
                message: "아이디 또는 비밀번호 오류"
            });

        }

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "DB 오류"
        });

    }
});

module.exports = router;
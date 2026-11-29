const express = require("express");
const pool = require("./db");

const app = express();

const port = process.env.PORT || 3000;

app.use(express.json());

app.get("/", (req, res) => {
    res.send("Сервер медицинского центра работает!");
});

// Информация о приложении
app.get("/api/info", (req, res) => {
    res.json({
        название: "Медицинский центр",
        технология: "Node.js + Express",
        базаДанных: "PostgreSQL",
        описание: "REST API для работы с пациентами и врачами"
    });
});

// Тестовый POST-запрос
app.post("/api/test", (req, res) => {
    res.json({
        сообщение: "Данные успешно получены",
        полученныеДанные: req.body
    });
});

app.get("/api/test-db", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT current_database() AS database"
        );

        res.json({
            сообщение: "Подключение к базе данных успешно!",
            базаДанных: result.rows[0].database
        });
    } catch (error) {
        console.error("Ошибка подключения к базе данных:", error);

        res.status(500).json({
            сообщение: "Ошибка подключения к базе данных"
        });
    }
});

app.get("/api/columns", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                table_name,
                column_name,
                data_type,
                is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name IN ('Patients', 'Doctors')
            ORDER BY table_name, ordinal_position;
        `);

        res.json({
            сообщение: "Структура таблиц базы данных",
            столбцы: result.rows
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка получения структуры таблиц"
        });
    }
});

// Получение списка пациентов
app.get("/api/patients", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT *
            FROM "Patients"
            ORDER BY "Id";
        `);

        res.json(result.rows);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка получения списка пациентов"
        });
    }
});

// Поиск пациентов по ФИО
app.get("/api/patients/search", async (req, res) => {
    try {
        const name = req.query.name || "";

        const result = await pool.query(
            `SELECT *
             FROM "Patients"
             WHERE "FullName" ILIKE $1
             ORDER BY "Id"`,
            [`%${name}%`]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка поиска пациентов"
        });
    }
});

// Получение списка врачей
app.get("/api/doctors", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT *
            FROM "Doctors"
            ORDER BY "Id";
        `);

        res.json(result.rows);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка получения списка врачей"
        });
    }
});

// Поиск врачей по ФИО
app.get("/api/doctors/search", async (req, res) => {
    try {
        const name = req.query.name || "";

        const result = await pool.query(
            `SELECT *
             FROM "Doctors"
             WHERE "FullName" ILIKE $1
             ORDER BY "Id"`,
            [`%${name}%`]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка поиска врачей"
        });
    }
});

// Получение пациента по ID
app.get("/api/patients/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'SELECT * FROM "Patients" WHERE "Id" = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                сообщение: "Пациент не найден"
            });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка получения данных пациента"
        });
    }
});

// Получение врача по ID
app.get("/api/doctors/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'SELECT * FROM "Doctors" WHERE "Id" = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                сообщение: "Врач не найден"
            });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка получения данных врача"
        });
    }
});

// Добавление нового пациента
app.post("/api/patients", async (req, res) => {
    try {
        const {
            fullName,
            age,
            doctorId,
            appointmentDate,
            diagnosis,
            isActive
        } = req.body;

        if (
            !fullName ||
            !Number.isInteger(Number(age)) ||
            Number(age) <= 0 ||
            !doctorId ||
            !appointmentDate
        ) {
            return res.status(400).json({
                сообщение: "Некорректные данные пациента"
            });
        }

        const result = await pool.query(
            `INSERT INTO "Patients"
            ("FullName", "Age", "DoctorId", "AppointmentDate",
             "Diagnosis", "IsActive", "CreatedAt")
            VALUES ($1, $2, $3, $4, $5, $6, NOW())
            RETURNING *`,
            [
                fullName,
                age,
                doctorId,
                appointmentDate,
                diagnosis,
                isActive ?? true
            ]
        );

        res.status(201).json({
            сообщение: "Пациент успешно добавлен",
            пациент: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка добавления пациента"
        });
    }
});

// Добавление нового врача
app.post("/api/doctors", async (req, res) => {
    try {
        const {
            fullName,
            specialty,
            experienceYears,
            office,
            isActive
        } = req.body;

        if (
            !fullName ||
            !specialty ||
            !Number.isInteger(Number(experienceYears)) ||
            Number(experienceYears) < 0 ||
            office === undefined ||
            office === null
        ) {
            return res.status(400).json({
                сообщение: "Некорректные данные врача"
            });
        }

        const result = await pool.query(
            `INSERT INTO "Doctors"
            ("FullName", "Specialty", "ExperienceYears",
             "Office", "IsActive")
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [
                fullName,
                specialty,
                experienceYears,
                office,
                isActive ?? true
            ]
        );

        res.status(201).json({
            сообщение: "Врач успешно добавлен",
            врач: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка добавления врача"
        });
    }
});

// Обновление данных врача
app.put("/api/doctors/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const {
            fullName,
            specialty,
            experienceYears,
            office,
            isActive
        } = req.body;

        const result = await pool.query(
            `UPDATE "Doctors"
             SET "FullName" = $1,
                 "Specialty" = $2,
                 "ExperienceYears" = $3,
                 "Office" = $4,
                 "IsActive" = $5
             WHERE "Id" = $6
             RETURNING *`,
            [
                fullName,
                specialty,
                experienceYears,
                office,
                isActive,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                сообщение: "Врач не найден"
            });
        }

        res.json({
            сообщение: "Данные врача успешно обновлены",
            врач: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка обновления данных врача"
        });
    }
});

// Обновление данных пациента
app.put("/api/patients/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const {
            fullName,
            age,
            doctorId,
            appointmentDate,
            diagnosis,
            isActive
        } = req.body;

        const result = await pool.query(
            `UPDATE "Patients"
             SET "FullName" = $1,
                 "Age" = $2,
                 "DoctorId" = $3,
                 "AppointmentDate" = $4,
                 "Diagnosis" = $5,
                 "IsActive" = $6
             WHERE "Id" = $7
             RETURNING *`,
            [
                fullName,
                age,
                doctorId,
                appointmentDate,
                diagnosis,
                isActive,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                сообщение: "Пациент не найден"
            });
        }

        res.json({
            сообщение: "Данные пациента успешно обновлены",
            пациент: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка обновления данных пациента"
        });
    }
});

// Удаление пациента
app.delete("/api/patients/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'DELETE FROM "Patients" WHERE "Id" = $1 RETURNING *',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                сообщение: "Пациент не найден"
            });
        }

        res.json({
            сообщение: "Пациент успешно удалён",
            пациент: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка удаления пациента"
        });
    }
});

// Удаление врача
app.delete("/api/doctors/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'DELETE FROM "Doctors" WHERE "Id" = $1 RETURNING *',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                сообщение: "Врач не найден"
            });
        }

        res.json({
            сообщение: "Врач успешно удалён",
            врач: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Ошибка удаления врача"
        });
    }
});

app.listen(port, "0.0.0.0", () => {
    console.log(`Сервер запущен на порту ${port}`);
});

app.get("/api/tables", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            ORDER BY table_name;
        `);

        res.json({
            сообщение: "Список таблиц базы данных",
            таблицы: result.rows
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            сообщение: "Не удалось получить список таблиц"
        });
    }
});

// Обработка неизвестных маршрутов
app.use((req, res) => {
    res.status(404).json({
        сообщение: "Маршрут не найден"
    });
});
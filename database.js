const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

let dbPath = path.join(__dirname, 'library.db');

if (process.env.VERCEL) {
    const tmpPath = path.join('/tmp', 'library.db');
    if (!fs.existsSync(tmpPath)) {
        try {
            fs.copyFileSync(dbPath, tmpPath);
            console.log('Database copied to /tmp for Vercel execution.');
        } catch (err) {
            console.error('Error copying database to /tmp', err);
        }
    }
    dbPath = tmpPath;
}

const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS unlock_codes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE NOT NULL,
            is_used INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            role TEXT DEFAULT 'user',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    db.get("SELECT count(*) as count FROM unlock_codes", (err, row) => {
        if (err) {
            console.error(err.message);
            return;
        }

        if (row.count === 0) {
            const codes = ['LIBRARY2024', 'ANIMAX', 'OTAKU99', 'COLEGIO2024'];
            const stmt = db.prepare("INSERT INTO unlock_codes (code) VALUES (?)");
            codes.forEach(code => stmt.run(code));
            stmt.finalize();
            console.log('Database seeded with initial codes.');
        } else {
            console.log('Database already contains codes.');
        }
    });

    db.get("SELECT count(*) as count FROM users WHERE username = 'admin'", (err, row) => {
        if (err) {
            console.error(err.message);
            return;
        }

        if (row.count === 0) {
            const salt = crypto.randomBytes(16).toString('hex');
            const passwordHash = hashPassword('admin123', salt);
            db.run(
                "INSERT INTO users (username, email, password_hash, salt, role) VALUES (?, ?, ?, ?, ?)",
                ['admin', 'admin@otakulibrary.com', passwordHash, salt, 'admin']
            );
            console.log('Admin user created (admin / admin123).');
        } else {
            console.log('Admin user already exists.');
        }
    });
});

function hashPassword(password, salt) {
    return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
}

function verifyPassword(password, hash, salt) {
    return hashPassword(password, salt) === hash;
}

module.exports = { db, hashPassword, verifyPassword };

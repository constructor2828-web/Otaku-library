const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Temporary JSON file workaround for Vercel
const tmpPath = process.env.VERCEL ? path.join('/tmp', 'database.json') : path.join(__dirname, 'database.json');

function hashPassword(password, salt) {
    return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
}

function verifyPassword(password, hash, salt) {
    return hashPassword(password, salt) === hash;
}

const adminSalt = crypto.randomBytes(16).toString('hex');
const defaultData = {
    unlock_codes: [
        { id: 1, code: 'LIBRARY2024', is_used: 0 },
        { id: 2, code: 'ANIMAX', is_used: 0 },
        { id: 3, code: 'OTAKU99', is_used: 0 },
        { id: 4, code: 'COLEGIO2024', is_used: 0 }
    ],
    users: [
        {
            id: 1,
            username: 'admin',
            email: 'admin@otakulibrary.com',
            password_hash: hashPassword('admin123', adminSalt),
            salt: adminSalt,
            role: 'admin'
        }
    ]
};

function readData() {
    try {
        if (fs.existsSync(tmpPath)) {
            return JSON.parse(fs.readFileSync(tmpPath, 'utf8'));
        }
    } catch(e) {
        console.error("Error reading mock DB:", e);
    }
    // Write defaults if missing
    writeData(defaultData);
    return JSON.parse(JSON.stringify(defaultData));
}

function writeData(data) {
    try {
        fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    } catch(e) {
        console.error("Error writing mock DB:", e);
    }
}

// Load in memory
let memDb = readData();

// Mock SQLite wrapper to fool our server.js
const db = {
    lastID: 0,
    get: function(query, params, callback) {
        if (typeof params === 'function') {
            callback = params;
            params = [];
        }
        setTimeout(() => {
            try {
                if (query.includes('FROM unlock_codes')) {
                    const row = memDb.unlock_codes.find(c => c.code === params[0] && c.is_used === 0);
                    return callback(null, row);
                }
                if (query.includes('FROM users')) {
                    const row = memDb.users.find(u => u.username === params[0] || u.email === params[1]);
                    return callback(null, row);
                }
                callback(null, undefined);
            } catch(e) {
                callback(e);
            }
        }, 0);
    },
    run: function(query, params, callback) {
        if (typeof params === 'function') {
            callback = params;
            params = [];
        }
        setTimeout(() => {
            try {
                if (query.includes('INSERT INTO unlock_codes')) {
                    if (memDb.unlock_codes.find(c => c.code === params[0])) {
                        return callback(new Error('UNIQUE constraint failed'));
                    }
                    const newId = memDb.unlock_codes.length ? Math.max(...memDb.unlock_codes.map(x => x.id)) + 1 : 1;
                    memDb.unlock_codes.push({ id: newId, code: params[0], is_used: 0 });
                    writeData(memDb);
                    db.lastID = newId;
                    return callback(null);
                }
                if (query.includes('INSERT INTO users')) {
                    if (memDb.users.find(u => u.username === params[0] || u.email === params[1])) {
                        return callback(new Error('UNIQUE constraint failed: users.username OR users.email'));
                    }
                    const newId = memDb.users.length ? Math.max(...memDb.users.map(x => x.id)) + 1 : 1;
                    memDb.users.push({
                        id: newId,
                        username: params[0],
                        email: params[1],
                        password_hash: params[2],
                        salt: params[3],
                        role: 'user'
                    });
                    writeData(memDb);
                    db.lastID = newId;
                    return callback(null);
                }
                callback(null);
            } catch(e) {
                callback(e);
            }
        }, 0);
    }
};

module.exports = { db, hashPassword, verifyPassword };

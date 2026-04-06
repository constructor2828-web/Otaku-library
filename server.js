const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const { db, hashPassword, verifyPassword } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

function generateToken(user) {
    const payload = { id: user.id, username: user.username, role: user.role };
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const exp = Date.now() + 24 * 60 * 60 * 1000;
    const data = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
    const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${data}`).digest('base64url');
    return `${header}.${data}.${signature}`;
}

function verifyToken(token) {
    try {
        const [header, data, signature] = token.split('.');
        const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${data}`).digest('base64url');
        if (signature !== expectedSig) return null;
        const payload = JSON.parse(Buffer.from(data, 'base64url').toString());
        if (payload.exp < Date.now()) return null;
        return payload;
    } catch {
        return null;
    }
}

app.use((req, res, next) => {
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
        const payload = verifyToken(auth.slice(7));
        if (payload) {
            req.user = payload;
        }
    }
    next();
});

app.post('/api/unlock', (req, res) => {
    const { code } = req.body;
    if (!code) {
        return res.status(400).json({ success: false, message: 'Código es requerido' });
    }
    const query = "SELECT * FROM unlock_codes WHERE code = ? AND is_used = 0";
    db.get(query, [code.toUpperCase()], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ success: false, message: 'Error en el servidor' });
        }
        if (row) {
            res.json({ success: true, message: '¡Contenido desbloqueado con éxito!' });
        } else {
            res.status(401).json({ success: false, message: 'Código inválido o ya utilizado' });
        }
    });
});

app.post('/api/admin/register', (req, res) => {
    const { code } = req.body;
    if (!code) return res.status(400).json({ success: false, message: 'Código requerido' });
    db.run("INSERT INTO unlock_codes (code) VALUES (?)", [code.toUpperCase()], (err) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ success: false, message: 'Error registrando código o código duplicado' });
        }
        console.log(`Nueva clave registrada administrativamente: ${code}`);
        res.json({ success: true, message: 'Clave registrada con éxito' });
    });
});

app.post('/api/auth/register', (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
        return res.status(400).json({ success: false, message: 'Todos los campos son requeridos' });
    }
    if (username.length < 3 || password.length < 6) {
        return res.status(400).json({ success: false, message: 'Usuario min 3 chars, contraseña min 6 chars' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ success: false, message: 'Email inválido' });
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    db.run(
        "INSERT INTO users (username, email, password_hash, salt) VALUES (?, ?, ?, ?)",
        [username, email, passwordHash, salt],
        (err) => {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(400).json({ success: false, message: 'Usuario o email ya existe' });
                }
                console.error(err.message);
                return res.status(500).json({ success: false, message: 'Error en el servidor' });
            }
            const user = { id: db.lastID, username, email, role: 'user' };
            const token = generateToken(user);
            res.json({ success: true, token, user: { id: user.id, username: user.username, email: user.email, role: user.role } });
        }
    );
});

app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Usuario y contraseña requeridos' });
    }
    db.get("SELECT * FROM users WHERE username = ? OR email = ?", [username, username], (err, user) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ success: false, message: 'Error en el servidor' });
        }
        if (!user || !verifyPassword(password, user.password_hash, user.salt)) {
            return res.status(401).json({ success: false, message: 'Credenciales inválidas' });
        }
        const token = generateToken(user);
        res.json({ success: true, token, user: { id: user.id, username: user.username, email: user.email, role: user.role } });
    });
});

app.get('/api/auth/me', (req, res) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'No autenticado' });
    }
    res.json({ success: true, user: req.user });
});

app.post('/api/auth/logout', (req, res) => {
    res.json({ success: true, message: 'Sesión cerrada' });
});

if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`Servidor de Otaku Library corriendo en http://localhost:${PORT}`);
    });
}

module.exports = app;

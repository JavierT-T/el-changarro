require('dotenv').config();
const express = require('express');
const path = require('path');
const { conectarSupabase, pool } = require('./Backend/dbSupabase');

let bcrypt = null;
try {
    bcrypt = require('bcryptjs');
} catch (_) {
    // Si no está instalado bcryptjs, se usará comparación directa
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Sirve todos tus archivos HTML y tu carpeta css automáticamente
app.use(express.static(__dirname));

// Conecta con PostgreSQL / Supabase
conectarSupabase();

// Página principal que abrirá Render al entrar a tu link
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Login.html'));
});

// Autenticación contra tabla usuarios en Supabase
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Ingresa tu correo y contraseña' });
    }

    try {
        const resultado = await pool.query(
            'SELECT id, nombre, email, password_hash, telefono, fecha_registro FROM usuarios WHERE LOWER(email) = LOWER($1) LIMIT 1',
            [email.trim()]
        );

        if (resultado.rows.length === 0) {
            return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
        }

        const usuarioDb = resultado.rows[0];
        let passwordValido = false;

        if (
            bcrypt &&
            typeof usuarioDb.password_hash === 'string' &&
            (usuarioDb.password_hash.startsWith('$2a$') || usuarioDb.password_hash.startsWith('$2b$'))
        ) {
            passwordValido = await bcrypt.compare(password, usuarioDb.password_hash);
        } else {
            passwordValido = password === usuarioDb.password_hash;
        }

        if (!passwordValido) {
            return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
        }

        const usuarioSeguro = {
            id: usuarioDb.id,
            nombre: usuarioDb.nombre,
            email: usuarioDb.email,
            telefono: usuarioDb.telefono,
            fecha_registro: usuarioDb.fecha_registro
        };

        return res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            usuario: usuarioSeguro
        });
    } catch (error) {
        console.error('Error en /api/auth/login:', error);
        return res.status(500).json({ error: 'Error interno al consultar la base de datos' });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});
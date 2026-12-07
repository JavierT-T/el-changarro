require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const { conectarSupabase, pool } = require('./Backend/dbSupabase');
const conectarMongo = require('./Backend/dbMongo');

let bcrypt = null;
try {
  bcrypt = require('bcryptjs');
} catch (_) {
  // Si no está instalado bcryptjs, se usará comparación directa
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Sirve todos tus archivos HTML y tu carpeta css automáticamente
app.use(express.static(__dirname));

// Conecta con ambas bases de datos (PostgreSQL/Supabase y MongoDB Atlas)
conectarSupabase();
conectarMongo();

// Página principal que abrirá Render al entrar a tu link
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'Login.html'));
});

// ==========================================
// 1. RUTAS SQL (SUPABASE) - AUTENTICACIÓN
// ==========================================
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

// ==========================================
// 2. RUTAS NoSQL (MONGODB) - COMERCIOS LOCALES
// ==========================================
const servicioSchema = new mongoose.Schema(
  {
    nombre: String,
    titulo: String,
    modalidad: String,
    ubicacion: String,
    promocion: String,
    horario: String,
    descripcion: String,
    imagen: String,
    extras: mongoose.Schema.Types.Mixed
  },
  { collection: 'servicios', strict: false }
);

const Servicio = mongoose.model('Servicio', servicioSchema);

function construirFiltroId(id) {
  if (mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id) {
    return { _id: new mongoose.Types.ObjectId(id) };
  }
  return { _id: id };
}

app.get('/api/nosql/servicios', async (req, res) => {
  try {
    const docs = await mongoose.connection.db
      .collection('servicios')
      .find({})
      .sort({ _id: -1 })
      .toArray();
    res.json(docs);
  } catch (error) {
    console.error('Error en GET /api/nosql/servicios:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/nosql/servicios', async (req, res) => {
  try {
    const nuevo = new Servicio(req.body);
    const guardado = await nuevo.save();
    res.status(201).json(guardado);
  } catch (error) {
    console.error('Error en POST /api/nosql/servicios:', error);
    res.status(500).json({ error: 'Error al guardar servicio' });
  }
});

app.put('/api/nosql/servicios/:id', async (req, res) => {
  try {
    const datosActualizar = { ...req.body };
    delete datosActualizar._id;

    const resultado = await mongoose.connection.db
      .collection('servicios')
      .findOneAndUpdate(
        construirFiltroId(req.params.id),
        { $set: datosActualizar },
        { returnDocument: 'after' }
      );

    if (!resultado) {
      return res.status(404).json({ error: 'Comercio no encontrado' });
    }

    res.json(resultado);
  } catch (error) {
    console.error('Error en PUT /api/nosql/servicios/:id:', error);
    res.status(500).json({ error: 'Error al actualizar el comercio' });
  }
});

app.delete('/api/nosql/servicios/:id', async (req, res) => {
  try {
    const eliminado = await mongoose.connection.db
      .collection('servicios')
      .deleteOne(construirFiltroId(req.params.id));

    if (!eliminado.deletedCount) {
      return res.status(404).json({ error: 'Comercio no encontrado' });
    }

    res.json({ mensaje: 'Comercio eliminado correctamente', id: req.params.id });
  } catch (error) {
    console.error('Error en DELETE /api/nosql/servicios/:id:', error);
    res.status(500).json({ error: 'Error al eliminar el comercio' });
  }
});

// ==========================================
// 3. RUTAS NoSQL (MONGODB) - PUBLICACIONES
// ==========================================
const publicacionSchema = new mongoose.Schema(
  {
    titulo: String,
    categoria: String,
    acepta_trueque: Boolean,
    atributos_dinamicos: mongoose.Schema.Types.Mixed,
    fecha_publicacion: { type: Date, default: Date.now }
  },
  { collection: 'publicaciones', strict: false }
);
const Publicacion = mongoose.model('Publicacion', publicacionSchema);

app.post('/api/nosql/publicaciones', async (req, res) => {
  try {
    const nueva = new Publicacion(req.body);
    const guardada = await nueva.save();
    res.status(201).json(guardada);
  } catch (error) {
    console.error('Error en POST /api/nosql/publicaciones:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/nosql/publicaciones', async (req, res) => {
  try {
    const { categoria } = req.query;
    const filtro = categoria
      ? { categoria: categoria }
      : { categoria: { $ne: 'Servicios Locales' } };

    const docs = await Publicacion.find(filtro).sort({ fecha_publicacion: -1 });
    res.json(docs);
  } catch (error) {
    console.error('Error en GET /api/nosql/publicaciones:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}`);
});
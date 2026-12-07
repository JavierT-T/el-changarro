require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");
const conectarMongo = require("./dbMongo");
const { conectarSupabase, pool } = require("./dbSupabase");

let bcrypt = null;
try {
  bcrypt = require("bcryptjs");
} catch (_) {
  // Si no está instalado bcryptjs, usa comparación directa
}

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..")));

conectarMongo();
conectarSupabase();

// Página principal (Login)
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "Login.html"));
});

// ==========================================
// 1. RUTAS NoSQL (MONGODB) - COMERCIOS LOCALES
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
  { collection: "servicios", strict: false }
);

const Servicio = mongoose.model("Servicio", servicioSchema);

function construirFiltroId(id) {
  if (mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id) {
    return { _id: new mongoose.Types.ObjectId(id) };
  }
  return { _id: id };
}

// OBTENER todos los comercios/servicios
app.get("/api/nosql/servicios", async (req, res) => {
  try {
    const docs = await mongoose.connection.db
      .collection("servicios")
      .find({})
      .sort({ _id: -1 })
      .toArray();
    res.json(docs);
  } catch (error) {
    console.error("Error en GET /api/nosql/servicios:", error);
    res.status(500).json({ error: error.message });
  }
});

// CREAR un nuevo comercio/servicio
app.post("/api/nosql/servicios", async (req, res) => {
  try {
    const nuevo = new Servicio(req.body);
    const guardado = await nuevo.save();
    res.status(201).json(guardado);
  } catch (error) {
    console.error("Error en POST /api/nosql/servicios:", error);
    res.status(500).json({ error: "Error al guardar servicio" });
  }
});

// EDITAR un comercio/servicio por su _id
app.put("/api/nosql/servicios/:id", async (req, res) => {
  try {
    const datosActualizar = { ...req.body };
    delete datosActualizar._id;

    const resultado = await mongoose.connection.db
      .collection("servicios")
      .findOneAndUpdate(
        construirFiltroId(req.params.id),
        { $set: datosActualizar },
        { returnDocument: "after" }
      );

    if (!resultado) {
      return res.status(404).json({ error: "Comercio no encontrado" });
    }

    res.json(resultado);
  } catch (error) {
    console.error("Error en PUT /api/nosql/servicios/:id:", error);
    res.status(500).json({ error: "Error al actualizar el comercio" });
  }
});

// ELIMINAR un comercio/servicio por su _id
app.delete("/api/nosql/servicios/:id", async (req, res) => {
  try {
    const eliminado = await mongoose.connection.db
      .collection("servicios")
      .deleteOne(construirFiltroId(req.params.id));

    if (!eliminado.deletedCount) {
      return res.status(404).json({ error: "Comercio no encontrado" });
    }

    res.json({ mensaje: "Comercio eliminado correctamente", id: req.params.id });
  } catch (error) {
    console.error("Error en DELETE /api/nosql/servicios/:id:", error);
    res.status(500).json({ error: "Error al eliminar el comercio" });
  }
});

// ==========================================
// 2. RUTAS NoSQL (MONGODB) - PUBLICACIONES
// ==========================================
const publicacionSchema = new mongoose.Schema(
  {
    titulo: String,
    categoria: String,
    acepta_trueque: Boolean,
    atributos_dinamicos: mongoose.Schema.Types.Mixed,
    fecha_publicacion: { type: Date, default: Date.now }
  },
  { collection: "publicaciones", strict: false }
);
const Publicacion = mongoose.model("Publicacion", publicacionSchema);

// Guardar nueva publicación desde Crear_Publicacion.html
app.post("/api/nosql/publicaciones", async (req, res) => {
  try {
    const nueva = new Publicacion(req.body);
    const guardada = await nueva.save();
    res.status(201).json(guardada);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obtener publicaciones filtradas por categoría (excluyendo Servicios Locales)
app.get("/api/nosql/publicaciones", async (req, res) => {
  try {
    const { categoria } = req.query;
    const filtro = categoria
      ? { categoria: categoria }
      : { categoria: { $ne: "Servicios Locales" } };

    const docs = await Publicacion.find(filtro).sort({ fecha_publicacion: -1 });
    res.json(docs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// EDITAR una publicación por su _id
app.put("/api/nosql/publicaciones/:id", async (req, res) => {
  try {
    const datosActualizar = { ...req.body };
    delete datosActualizar._id;

    const resultado = await mongoose.connection.db
      .collection("publicaciones")
      .findOneAndUpdate(
        construirFiltroId(req.params.id),
        { $set: datosActualizar },
        { returnDocument: "after" }
      );

    if (!resultado) {
      return res.status(404).json({ error: "Publicación no encontrada" });
    }

    res.json(resultado);
  } catch (error) {
    console.error("Error en PUT /api/nosql/publicaciones/:id:", error);
    res.status(500).json({ error: "Error al actualizar la publicación" });
  }
});

// ELIMINAR una publicación por su _id
app.delete("/api/nosql/publicaciones/:id", async (req, res) => {
  try {
    const eliminado = await mongoose.connection.db
      .collection("publicaciones")
      .deleteOne(construirFiltroId(req.params.id));

    if (!eliminado.deletedCount) {
      return res.status(404).json({ error: "Publicación no encontrada" });
    }

    res.json({ mensaje: "Publicación eliminada correctamente", id: req.params.id });
  } catch (error) {
    console.error("Error en DELETE /api/nosql/publicaciones/:id:", error);
    res.status(500).json({ error: "Error al eliminar la publicación" });
  }
});

// ==========================================
// 3. RUTAS SQL (SUPABASE) - LOGIN
// ==========================================
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Ingresa tu correo y contraseña" });
  }

  try {
    const resultado = await pool.query(
      "SELECT id, nombre, email, password_hash, telefono, fecha_registro FROM usuarios WHERE LOWER(email) = LOWER($1) LIMIT 1",
      [email.trim()]
    );

    if (resultado.rows.length === 0) {
      return res.status(401).json({ error: "Correo o contraseña incorrectos" });
    }

    const usuarioDb = resultado.rows[0];
    let passwordValido = false;

    if (
      bcrypt &&
      typeof usuarioDb.password_hash === "string" &&
      (usuarioDb.password_hash.startsWith("$2a$") || usuarioDb.password_hash.startsWith("$2b$"))
    ) {
      passwordValido = await bcrypt.compare(password, usuarioDb.password_hash);
    } else {
      passwordValido = password === usuarioDb.password_hash;
    }

    if (!passwordValido) {
      return res.status(401).json({ error: "Correo o contraseña incorrectos" });
    }

    const usuarioSeguro = {
      id: usuarioDb.id,
      nombre: usuarioDb.nombre,
      email: usuarioDb.email,
      telefono: usuarioDb.telefono,
      fecha_registro: usuarioDb.fecha_registro
    };

    return res.status(200).json({
      mensaje: "Inicio de sesión exitoso",
      usuario: usuarioSeguro
    });
  } catch (error) {
    console.error("Error en /api/auth/login:", error);
    return res.status(500).json({ error: "Error interno al consultar la base de datos" });
  }
});

// ==========================================
// 4. RUTAS SQL (SUPABASE) - TRANSACCIONES / TRUEQUES
// ==========================================

// Obtener lista de usuarios (para seleccionar a quién proponerle el trueque/compra)
app.get("/api/sql/usuarios", async (req, res) => {
  try {
    const resultado = await pool.query(
      "SELECT id, nombre, email FROM usuarios ORDER BY nombre ASC"
    );
    res.json(resultado.rows);
  } catch (error) {
    console.error("Error en GET /api/sql/usuarios:", error);
    res.status(500).json({ error: "Error al obtener usuarios" });
  }
});

// Obtener historial de transacciones con doble JOIN a usuarios (comprador y vendedor)
app.get("/api/sql/transacciones", async (req, res) => {
  try {
    const query = `
      SELECT 
        t.id,
        t.comprador_id,
        t.vendedor_id,
        t.tipo,
        t.monto,
        t.estatus,
        t.fecha,
        c.nombre AS comprador_nombre,
        c.email AS comprador_email,
        v.nombre AS vendedor_nombre,
        v.email AS vendedor_email
      FROM transacciones t
      INNER JOIN usuarios c ON t.comprador_id = c.id
      INNER JOIN usuarios v ON t.vendedor_id = v.id
      ORDER BY t.fecha DESC
    `;
    const resultado = await pool.query(query);
    res.json(resultado.rows);
  } catch (error) {
    console.error("Error en GET /api/sql/transacciones:", error);
    res.status(500).json({ error: "Error al consultar transacciones" });
  }
});

// Registrar una nueva transacción (TRUEQUE o COMPRA)
app.post("/api/sql/transacciones", async (req, res) => {
  const { comprador_id, vendedor_id, tipo, monto } = req.body;

  if (!comprador_id || !vendedor_id || !tipo) {
    return res.status(400).json({ error: "Faltan datos obligatorios (comprador, vendedor o tipo)" });
  }

  try {
    const query = `
      INSERT INTO transacciones (comprador_id, vendedor_id, tipo, monto, estatus, fecha)
      VALUES ($1, $2, $3, $4, 'PENDIENTE', NOW())
      RETURNING *
    `;
    const valores = [
      Number(comprador_id),
      Number(vendedor_id),
      String(tipo).toUpperCase(),
      Number(monto) || 0
    ];

    const resultado = await pool.query(query, valores);
    res.status(201).json(resultado.rows[0]);
  } catch (error) {
    console.error("Error en POST /api/sql/transacciones:", error);
    res.status(500).json({ error: error.detail || error.message });
  }
});

// Actualizar estatus de la transacción (COMPLETADO / RECHAZADO)
app.put("/api/sql/transacciones/:id", async (req, res) => {
  const { estatus } = req.body;

  if (!estatus) {
    return res.status(400).json({ error: "Debes enviar el nuevo estatus" });
  }

  try {
    const resultado = await pool.query(
      "UPDATE transacciones SET estatus = $1 WHERE id = $2 RETURNING *",
      [String(estatus).toUpperCase(), req.params.id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: "Transacción no encontrada" });
    }

    res.json(resultado.rows[0]);
  } catch (error) {
    console.error("Error en PUT /api/sql/transacciones/:id:", error);
    res.status(500).json({ error: error.detail || error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
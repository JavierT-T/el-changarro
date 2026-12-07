require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const conectarMongo = require("./dbMongo");

const app = express();
app.use(cors());
app.use(express.json());
const path = require("path");
app.use(express.static(path.join(__dirname, "..")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "Login.html"));
});
conectarMongo();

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
// Servicio = mongoose.model("Servicio", servicioSchema); ---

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

// 1. Guardar nueva publicación desde Crear_Publicacion.html
app.post("/api/nosql/publicaciones", async (req, res) => {
  try {
    const nueva = new Publicacion(req.body);
    const guardada = await nueva.save();
    res.status(201).json(guardada);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Obtener publicaciones filtradas por categoría (excluyendo Servicios Locales)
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

const pool = require("./dbSupabase");

// Ruta de inicio de sesión contra Supabase
app.post("/api/sql/login", async (req, res) => {
  const { correo, password } = req.body;
  try {
    const resultado = await pool.query(
      "SELECT * FROM usuarios WHERE correo = $1",
      [correo]
    );

    if (resultado.rows.length === 0) {
      return res.status(401).json({ error: "Correo o contraseña incorrectos" });
    }

    const usuario = resultado.rows[0];
    const passGuardada = usuario.password_hash || usuario.password || usuario.contrasena;

    if (passGuardada !== password) {
      return res.status(401).json({ error: "Correo o contraseña incorrectos" });
    }

    res.json({
      mensaje: "Inicio de sesión exitoso",
      usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo }
    });
  } catch (error) {
    console.error("Error en POST /api/sql/login:", error.message);
    res.status(500).json({ error: "Error interno al consultar la base de datos" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
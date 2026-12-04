require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const conectarMongo = require("./dbMongo");

const app = express();
app.use(cors());
app.use(express.json());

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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
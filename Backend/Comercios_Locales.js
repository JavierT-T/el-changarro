require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const conectarMongo = require("./dbMongo");

const app = express();
app.use(cors());
app.use(express.json());

conectarMongo();

// Esquema flexible (NoSQL) sin relación con tablas SQL
const servicioSchema = new mongoose.Schema(
  {
    titulo: String,
    modalidad: String,
    promocion: String,
    descripcion: String,
    extras: mongoose.Schema.Types.Mixed
  },
  { collection: "servicios", strict: false }
);

const Servicio = mongoose.model("Servicio", servicioSchema);

app.get("/api/nosql/servicios", async (req, res) => {
  try {
    const servicios = await Servicio.find().sort({ _id: -1 });
    res.json(servicios);
  } catch (error) {
    res.status(500).json({ error: "Error al leer servicios" });
  }
});

app.post("/api/nosql/servicios", async (req, res) => {
  try {
    const nuevo = new Servicio(req.body);
    const guardado = await nuevo.save();
    res.status(201).json(guardado);
  } catch (error) {
    res.status(500).json({ error: "Error al guardar servicio" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
const mongoose = require("mongoose");

async function conectarMongo() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB (NoSQL) conectado a El_Changarro");
  } catch (error) {
    console.error("Error conectando a MongoDB:", error.message);
  }
}

module.exports = conectarMongo;
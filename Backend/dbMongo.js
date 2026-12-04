const mongoose = require("mongoose");

async function conectarMongo() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: "El_Changarro"
    });
    console.log("Conectado a BD real:", mongoose.connection.db.databaseName);
  } catch (error) {
    console.error("Error conectando a MongoDB:", error.message);
  }
}

module.exports = conectarMongo;
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.SQL_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function conectarSupabase() {
  try {
    const client = await pool.connect();
    console.log("PostgreSQL / Supabase (SQL) conectado a El_Changarro");
    client.release();
  } catch (error) {
    console.error("Error conectando a Supabase:", error.message);
  }
}

module.exports = { conectarSupabase, pool };
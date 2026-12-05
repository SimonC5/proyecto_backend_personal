const fs = require('node:fs/promises');
const path = require('node:path');
const {createRequire} = require('node:module');

const serviceDirectory = path.resolve(__dirname,'../srv-autenticacion');
const serviceRequire = createRequire(path.join(serviceDirectory,'package.json'));
const {Client} = serviceRequire('pg');
serviceRequire('dotenv').config({path:path.join(serviceDirectory,'.env')});

const sqlDirectory = path.resolve(__dirname,'../parametrization');
const scripts = ['authentication.sql','personal_management.sql'];

async function setupDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Configura DATABASE_URL en srv-autenticacion/.env antes de ejecutar este script');
  }

  const client = new Client({connectionString:process.env.DATABASE_URL});
  let connected = false;
  try {
    await client.connect();
    connected = true;
    for (const file of scripts) {
      const sql = await fs.readFile(path.join(sqlDirectory,file),'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('COMMIT');
        console.log(`Esquema aplicado: ${file}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    if (connected) await client.end();
  }
}

setupDatabase().catch(error => {
  console.error(`No se pudieron aplicar los esquemas: ${error.message}`);
  process.exitCode = 1;
});
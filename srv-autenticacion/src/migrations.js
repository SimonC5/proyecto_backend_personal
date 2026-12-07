// Migraciones idempotentes que se aplican al arrancar, para no depender de ejecutar SQL a mano
// después de actualizar el servicio. Solo tocan el esquema authentication.
const {getPool}=require('./db');
const MIGRATIONS=[
  'ALTER TABLE authentication.oauth_states ADD COLUMN IF NOT EXISTS redirect_uri VARCHAR(500)',
  'ALTER TABLE authentication.oauth_states ADD COLUMN IF NOT EXISTS used_at TIMESTAMPTZ',
  'ALTER TABLE authentication.oauth_states ADD COLUMN IF NOT EXISTS result_url TEXT',
];
async function runMigrations(){
  if(!process.env.DATABASE_URL)return;
  for(const sql of MIGRATIONS){
    try{await getPool().query(sql);}
    catch(e){console.error('No se pudo aplicar la migración:',e.message);}
  }
}
module.exports={runMigrations};

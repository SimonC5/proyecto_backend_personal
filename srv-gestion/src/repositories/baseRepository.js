// Patrón Repository: toda la persistencia SQL vive en esta capa. Controladores y servicios
// solo llaman métodos con nombre de negocio (listar, crear, ...) y nunca escriben SQL.
const {getPool}=require('../db');
class BaseRepository {
  query(sql,params=[]){return getPool().query(sql,params);}
  async one(sql,params){const r=await this.query(sql,params);return r.rows[0]||null;}
  async many(sql,params){return (await this.query(sql,params)).rows;}
}
module.exports={BaseRepository};

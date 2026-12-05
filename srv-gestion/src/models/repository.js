// Repository: el SQL queda aislado de controladores y rutas.
const {getPool}=require('../db');
const q=(sql,params=[])=>getPool().query(sql,params);
module.exports={q};

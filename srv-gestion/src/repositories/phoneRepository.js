const {BaseRepository}=require('./baseRepository');
const T='personal_management.telefono';
class PhoneRepository extends BaseRepository {
  list(){return this.many(`SELECT * FROM ${T} ORDER BY id`);}
  byPerson(usuarioId){return this.many(`SELECT * FROM ${T} WHERE usuario_id=$1 ORDER BY id`,[usuarioId]);}
  create({usuario_id,numero,tipo,activo}){return this.one(`INSERT INTO ${T}(usuario_id,numero,tipo,activo) VALUES($1,$2,$3,$4) RETURNING *`,[usuario_id,numero,tipo,activo]);}
  update(id,{numero,tipo,activo}){return this.one(`UPDATE ${T} SET numero=$1,tipo=$2,activo=$3 WHERE id=$4 RETURNING *`,[numero,tipo,activo,id]);}
  remove(id){return this.one(`DELETE FROM ${T} WHERE id=$1 RETURNING id`,[id]);}
}
module.exports=new PhoneRepository();

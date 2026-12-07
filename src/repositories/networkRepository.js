const {BaseRepository}=require('./baseRepository');
const T='personal_management.red_social';
class NetworkRepository extends BaseRepository {
  list(){return this.many(`SELECT * FROM ${T} ORDER BY nombre`);}
  async exists(id){return !!(await this.one(`SELECT 1 FROM ${T} WHERE id=$1`,[id]));}
  create(nombre){return this.one(`INSERT INTO ${T}(nombre) VALUES($1) RETURNING *`,[nombre]);}
  update(id,nombre){return this.one(`UPDATE ${T} SET nombre=$1 WHERE id=$2 RETURNING *`,[nombre,id]);}
  remove(id){return this.one(`DELETE FROM ${T} WHERE id=$1 RETURNING id`,[id]);}
}
module.exports=new NetworkRepository();

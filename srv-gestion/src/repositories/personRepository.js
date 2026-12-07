const {BaseRepository}=require('./baseRepository');
const T='personal_management';
const COLS=`u.id,u.nombre,u.apellido,to_char(u.fecha_nacimiento,'YYYY-MM-DD') fecha_nacimiento,u.ciudad,
  EXTRACT(YEAR FROM age(CURRENT_DATE,u.fecha_nacimiento))::int edad`;
const DETAIL=`${COLS},
  COALESCE((SELECT json_agg(t ORDER BY t.id) FROM (SELECT id,numero,tipo,activo FROM ${T}.telefono WHERE usuario_id=u.id) t),'[]') telefonos,
  COALESCE((SELECT json_agg(json_build_object('red_social_id',r.id,'redSocial',r.nombre,'url_perfil',p.url_perfil) ORDER BY r.nombre)
    FROM ${T}.perfil_social p JOIN ${T}.red_social r ON r.id=p.red_social_id WHERE p.usuario_id=u.id),'[]') perfiles`;
class PersonRepository extends BaseRepository {
  list(){return this.many(`SELECT ${COLS} FROM ${T}.usuario u WHERE u.estado=1 ORDER BY u.id`);}
  findActive(id){return this.one(`SELECT ${DETAIL} FROM ${T}.usuario u WHERE u.id=$1 AND u.estado=1`,[id]);}
  async existsActive(id){return !!(await this.one(`SELECT 1 FROM ${T}.usuario WHERE id=$1 AND estado=1`,[id]));}
  /** Personas activas con teléfonos y perfiles en una sola consulta (datos para reportes). */
  listWithDetail(){return this.many(`SELECT ${DETAIL} FROM ${T}.usuario u WHERE u.estado=1 ORDER BY u.apellido,u.nombre`);}
  create(values){return this.one(`INSERT INTO ${T}.usuario(nombre,apellido,fecha_nacimiento,ciudad) VALUES($1,$2,$3,$4) RETURNING id`,values);}
  update(id,values){return this.one(`UPDATE ${T}.usuario SET nombre=$1,apellido=$2,fecha_nacimiento=$3,ciudad=$4 WHERE id=$5 AND estado=1 RETURNING id`,[...values,id]);}
  softDelete(id){return this.one(`UPDATE ${T}.usuario SET estado=0 WHERE id=$1 AND estado=1 RETURNING id`,[id]);}
}
module.exports=new PersonRepository();

const {q}=require('./repository');
class Person {
  #nombre; #apellido; #fecha; #ciudad;
  constructor(d){const v=require('../services/validation');d=v.object(d);this.#nombre=v.text(d.nombre,'nombre',80);this.#apellido=v.text(d.apellido,'apellido',80);this.#fecha=v.date(d.fecha_nacimiento);this.#ciudad=v.text(d.ciudad,'ciudad',100);}
  values(){return [this.#nombre,this.#apellido,this.#fecha,this.#ciudad];}
}
const personModel={
  list:()=>q(`SELECT u.id,u.nombre,u.apellido,u.fecha_nacimiento,u.ciudad,
    EXTRACT(YEAR FROM age(CURRENT_DATE,u.fecha_nacimiento))::int edad
    FROM personal_management.usuario u WHERE estado=1 ORDER BY id`),
  detail:(id)=>q(`SELECT u.id,u.nombre,u.apellido,u.fecha_nacimiento,u.ciudad,
    EXTRACT(YEAR FROM age(CURRENT_DATE,u.fecha_nacimiento))::int edad,
    COALESCE((SELECT json_agg(t) FROM (SELECT id,numero,tipo,activo FROM personal_management.telefono WHERE usuario_id=u.id) t),'[]') telefonos,
    COALESCE((SELECT json_agg(json_build_object('redSocial',r.nombre,'url_perfil',p.url_perfil)) FROM personal_management.perfil_social p JOIN personal_management.red_social r ON r.id=p.red_social_id WHERE p.usuario_id=u.id),'[]') perfiles
    FROM personal_management.usuario u WHERE u.id=$1 AND u.estado=1`,[id]),
  create:async d=>{const p=new Person(d);return q('INSERT INTO personal_management.usuario(nombre,apellido,fecha_nacimiento,ciudad) VALUES($1,$2,$3,$4) RETURNING id',p.values());},
  update:async(id,d)=>{const p=new Person(d);return q('UPDATE personal_management.usuario SET nombre=$1,apellido=$2,fecha_nacimiento=$3,ciudad=$4 WHERE id=$5 AND estado=1 RETURNING id', [...p.values(),id]);},
  remove:id=>q('UPDATE personal_management.usuario SET estado=0 WHERE id=$1 AND estado=1 RETURNING id',[id])
};
module.exports={Person,personModel};

const {BaseRepository}=require('./baseRepository');
const S='personal_management';
const SELECT=`SELECT p.red_social_id,p.usuario_id,p.url_perfil,r.nombre red_social FROM ${S}.perfil_social p JOIN ${S}.red_social r ON r.id=p.red_social_id`;
class ProfileRepository extends BaseRepository {
  list(){return this.many(`${SELECT} ORDER BY p.usuario_id,r.nombre`);}
  byPerson(usuarioId){return this.many(`${SELECT} WHERE p.usuario_id=$1 ORDER BY r.nombre`,[usuarioId]);}
  create({red_social_id,usuario_id,url_perfil}){return this.one(`INSERT INTO ${S}.perfil_social(red_social_id,usuario_id,url_perfil) VALUES($1,$2,$3) RETURNING *`,[red_social_id,usuario_id,url_perfil]);}
  update(redSocialId,usuarioId,url){return this.one(`UPDATE ${S}.perfil_social SET url_perfil=$1 WHERE red_social_id=$2 AND usuario_id=$3 RETURNING *`,[url,redSocialId,usuarioId]);}
  remove(redSocialId,usuarioId){return this.one(`DELETE FROM ${S}.perfil_social WHERE red_social_id=$1 AND usuario_id=$2 RETURNING red_social_id`,[redSocialId,usuarioId]);}
}
module.exports=new ProfileRepository();

// Capa de servicio: reglas de negocio y validación. Usa los repositorios para la persistencia.
const v=require('./validation');
const {Person}=require('../models/personModel');
const people=require('../repositories/personRepository');
const phones=require('../repositories/phoneRepository');
const networks=require('../repositories/networkRepository');
const profiles=require('../repositories/profileRepository');

const notFound=msg=>Object.assign(new Error(msg),{status:404,publicMessage:msg,detalles:[]});
const found=(row,msg)=>{if(!row)throw notFound(msg);return row;};
async function activePerson(id,field='usuario_id'){
  if(!(await people.existsActive(id)))throw Object.assign(notFound('Persona no encontrada o inactiva'),{detalles:[field]});
  return id;
}

module.exports={
  // Personas
  listPeople:()=>people.list(),
  getPerson:async id=>found(await people.findActive(v.id(id)),'Persona no encontrada'),
  createPerson:async body=>people.create(new Person(body).values()),
  updatePerson:async(id,body)=>{const values=new Person(body).values();return found(await people.update(v.id(id),values),'Persona no encontrada');},
  deletePerson:async id=>found(await people.softDelete(v.id(id)),'Persona no encontrada'),
  reportData:()=>people.listWithDetail(),

  // Teléfonos
  listPhones:()=>phones.list(),
  phonesByPerson:async usuarioId=>phones.byPerson(await activePerson(v.idField(usuarioId,'usuarioId'),'usuarioId')),
  createPhone:async body=>{const d=v.onlyFields(v.object(body),['usuario_id','numero','tipo','activo']);
    const data={usuario_id:v.idField(d.usuario_id,'usuario_id'),numero:v.phone(d.numero),tipo:v.tipo(d.tipo),activo:v.boolean(d.activo)};
    await activePerson(data.usuario_id);return phones.create(data);},
  updatePhone:async(id,body)=>{const d=v.onlyFields(v.object(body),['numero','tipo','activo']);
    return found(await phones.update(v.id(id),{numero:v.phone(d.numero),tipo:v.tipo(d.tipo),activo:v.boolean(d.activo)}),'Teléfono no encontrado');},
  deletePhone:async id=>found(await phones.remove(v.id(id)),'Teléfono no encontrado'),

  // Redes sociales
  listNetworks:()=>networks.list(),
  createNetwork:async body=>{const d=v.onlyFields(v.object(body),['nombre']);return networks.create(v.text(d.nombre,'nombre',50));},
  updateNetwork:async(id,body)=>{const d=v.onlyFields(v.object(body),['nombre']);return found(await networks.update(v.id(id),v.text(d.nombre,'nombre',50)),'Red social no encontrada');},
  deleteNetwork:async id=>found(await networks.remove(v.id(id)),'Red social no encontrada'),

  // Perfiles sociales (relación persona - red social; duplicados => 409 por la llave primaria)
  listProfiles:()=>profiles.list(),
  profilesByPerson:async usuarioId=>profiles.byPerson(await activePerson(v.idField(usuarioId,'usuarioId'),'usuarioId')),
  createProfile:async body=>{const d=v.onlyFields(v.object(body),['red_social_id','usuario_id','url_perfil']);
    const data={red_social_id:v.idField(d.red_social_id,'red_social_id'),usuario_id:v.idField(d.usuario_id,'usuario_id'),url_perfil:v.url(d.url_perfil)};
    await activePerson(data.usuario_id);
    if(!(await networks.exists(data.red_social_id)))throw Object.assign(notFound('Red social no encontrada'),{detalles:['red_social_id']});
    return profiles.create(data);},
  updateProfile:async(redSocialId,usuarioId,body)=>{const d=v.onlyFields(v.object(body),['url_perfil']);
    return found(await profiles.update(v.idField(redSocialId,'redSocialId'),v.idField(usuarioId,'usuarioId'),v.url(d.url_perfil)),'Perfil no encontrado');},
  deleteProfile:async(redSocialId,usuarioId)=>found(await profiles.remove(v.idField(redSocialId,'redSocialId'),v.idField(usuarioId,'usuarioId')),'Perfil no encontrado'),
};

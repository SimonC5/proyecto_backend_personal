// Controladores: solo traducen HTTP <-> servicio. Los errores van al manejador central (next).
const service=require('../services/personalService');
const run=(fn,status=200)=>async(req,res,next)=>{try{res.status(status).json(await fn(req));}catch(e){next(e);}};

exports.listPeople=run(()=>service.listPeople());
exports.getPerson=run(req=>service.getPerson(req.params.id));
exports.createPerson=run(req=>service.createPerson(req.body),201);
exports.updatePerson=run(req=>service.updatePerson(req.params.id,req.body));
exports.deletePerson=run(async req=>{await service.deletePerson(req.params.id);return {mensaje:'Persona desactivada'};});
exports.reportData=run(()=>service.reportData());

exports.listPhones=run(()=>service.listPhones());
exports.phonesByPerson=run(req=>service.phonesByPerson(req.params.usuarioId));
exports.createPhone=run(req=>service.createPhone(req.body),201);
exports.updatePhone=run(req=>service.updatePhone(req.params.id,req.body));
exports.deletePhone=run(async req=>{await service.deletePhone(req.params.id);return {mensaje:'Teléfono eliminado'};});

exports.listNetworks=run(()=>service.listNetworks());
exports.createNetwork=run(req=>service.createNetwork(req.body),201);
exports.updateNetwork=run(req=>service.updateNetwork(req.params.id,req.body));
exports.deleteNetwork=run(async req=>{await service.deleteNetwork(req.params.id);return {mensaje:'Red eliminada'};});

exports.listProfiles=run(()=>service.listProfiles());
exports.profilesByPerson=run(req=>service.profilesByPerson(req.params.usuarioId));
exports.createProfile=run(req=>service.createProfile(req.body),201);
exports.updateProfile=run(req=>service.updateProfile(req.params.redSocialId,req.params.usuarioId,req.body));
exports.deleteProfile=run(async req=>{await service.deleteProfile(req.params.redSocialId,req.params.usuarioId);return {mensaje:'Perfil eliminado'};});

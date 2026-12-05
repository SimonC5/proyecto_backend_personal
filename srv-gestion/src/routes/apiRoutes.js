const r=require('express').Router(),c=require('../controllers/controller');
r.get('/usuarios/reporte',c.reportData);
r.get('/usuarios',c.listPeople);r.post('/usuarios',c.createPerson);r.get('/usuarios/:id',c.getPerson);r.put('/usuarios/:id',c.updatePerson);r.delete('/usuarios/:id',c.deletePerson);
r.get('/telefonos',c.listPhones);r.get('/telefonos/usuario/:usuarioId',c.phonesByPerson);r.post('/telefonos',c.createPhone);r.put('/telefonos/:id',c.updatePhone);r.delete('/telefonos/:id',c.deletePhone);
r.get('/redes-sociales',c.listNetworks);r.post('/redes-sociales',c.createNetwork);r.put('/redes-sociales/:id',c.updateNetwork);r.delete('/redes-sociales/:id',c.deleteNetwork);
r.get('/perfiles-sociales',c.listProfiles);r.get('/perfiles-sociales/usuario/:usuarioId',c.profilesByPerson);r.post('/perfiles-sociales',c.createProfile);r.put('/perfiles-sociales/:redSocialId/:usuarioId',c.updateProfile);r.delete('/perfiles-sociales/:redSocialId/:usuarioId',c.deleteProfile);
module.exports=r;

const r=require('express').Router(),c=require('../controllers/authController'),auth=require('../middleware/auth');
r.post('/registro',c.register); r.post('/verificar',c.verify); r.post('/reenviar-verificacion',c.resend);
r.post('/login',c.login); r.get('/perfil',auth,c.profile);
r.get('/google',c.oauthStart('google')); r.get('/google/callback',c.oauthCallback('google'));
r.get('/facebook',c.oauthStart('facebook')); r.get('/facebook/callback',c.oauthCallback('facebook'));
r.post('/oauth/token',c.oauthToken); r.get('/oauth/resultado',c.oauthResult);
module.exports=r;

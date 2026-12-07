const service=require('../services/authService');
const {getPool}=require('../db');
exports.register=async(req,res,next)=>{try{res.status(201).json(await service.register(req.body));}catch(e){next(e);}};
exports.verify=async(req,res,next)=>{try{res.json(await service.verify(req.body));}catch(e){next(e);}};
exports.resend=async(req,res,next)=>{try{res.json(await service.resend(req.body&&req.body.correo));}catch(e){next(e);}};
exports.login=async(req,res,next)=>{try{res.json(await service.login(req.body));}catch(e){next(e);}};
exports.profile=async(req,res,next)=>{try{const {rows}=await getPool().query('SELECT id,nombre,correo,verificado FROM authentication.accounts WHERE id=$1',[req.user.sub]); if(!rows[0])return res.status(404).json({error:'Cuenta no encontrada',detalles:[]});res.json(rows[0]);}catch(e){next(e);}};
exports.oauthStart=provider=>async(req,res,next)=>{try{res.redirect(await service.startOAuth(provider,req.query.redirect_uri));}catch(e){next(e);}};
exports.oauthCallback=provider=>async(req,res,next)=>{try{res.redirect(await service.completeOAuth(provider,req.query));}catch(e){next(e);}};
const esc=v=>String(v||'').replace(/[&<>"']/g,'');
exports.oauthResult=(req,res)=>res.type('html').send(req.query.error
  ?`<h2>Autenticación externa</h2><p>No se completó el ingreso: ${esc(req.query.error)}</p>`
  :`<h2>Autenticación externa</h2><p>Código de un solo uso: ${esc(req.query.codigo)}</p><p>Use POST /api/auth/oauth/token para canjearlo (vence en 5 minutos).</p>`);
exports.oauthToken=async(req,res,next)=>{try{res.json(await service.exchangeOAuthCode(req.body&&req.body.codigo));}catch(e){next(e);}};

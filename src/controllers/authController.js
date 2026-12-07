const service=require('../services/authService');
const {getPool}=require('../db');
exports.register=async(req,res,next)=>{try{res.status(201).json(await service.register(req.body));}catch(e){next(e);}};
exports.verify=async(req,res,next)=>{try{res.json(await service.verify(req.body));}catch(e){next(e);}};
exports.resend=async(req,res,next)=>{try{res.json(await service.resend(req.body&&req.body.correo));}catch(e){next(e);}};
exports.login=async(req,res,next)=>{try{res.json(await service.login(req.body));}catch(e){next(e);}};
exports.profile=async(req,res,next)=>{try{const {rows}=await getPool().query('SELECT id,nombre,correo,verificado FROM authentication.accounts WHERE id=$1',[req.user.sub]); if(!rows[0])return res.status(404).json({error:'Cuenta no encontrada',detalles:[]});res.json(rows[0]);}catch(e){next(e);}};
// Cookie con la dirección de retorno: si la vuelta del proveedor llega sin un state válido,
// se regresa a la app con ?error=... en lugar de mostrar JSON en el navegador.
const RETURN_COOKIE='oauth_retorno';
function readCookie(req,name){const m=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='));if(!m)return null;try{return decodeURIComponent(m.slice(name.length+1));}catch(_){return null;}}
exports.oauthStart=provider=>async(req,res,next)=>{try{
  const {url,redirectUri}=await service.startOAuth(provider,req.query.redirect_uri);
  res.cookie(RETURN_COOKIE,redirectUri,{httpOnly:true,sameSite:'lax',secure:req.secure||req.headers['x-forwarded-proto']==='https',maxAge:10*60*1000,path:'/api/auth'});
  res.redirect(url);}catch(e){next(e);}};
exports.oauthCallback=provider=>async(req,res,next)=>{try{res.redirect(await service.completeOAuth(provider,req.query));}catch(e){
  const saved=readCookie(req,RETURN_COOKIE);
  if(saved&&e.status&&e.status<500){try{return res.redirect(service.withParams(service.resolveRedirect(saved),{error:e.publicMessage||'No fue posible completar el ingreso externo'}));}catch(_){}}
  next(e);}};
const esc=v=>String(v||'').replace(/[&<>"']/g,'');
exports.oauthResult=(req,res)=>res.type('html').send(req.query.error
  ?`<h2>Autenticación externa</h2><p>No se completó el ingreso: ${esc(req.query.error)}</p>`
  :`<h2>Autenticación externa</h2><p>Código de un solo uso: ${esc(req.query.codigo)}</p><p>Use POST /api/auth/oauth/token para canjearlo (vence en 5 minutos).</p>`);
exports.oauthToken=async(req,res,next)=>{try{res.json(await service.exchangeOAuthCode(req.body&&req.body.codigo));}catch(e){next(e);}};

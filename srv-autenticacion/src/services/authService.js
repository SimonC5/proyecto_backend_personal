const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const emailjs = require('@emailjs/nodejs');
const { OAuth2Client } = require('google-auth-library');
const {getPool} = require('../db');
const {LoginStrategyFactory} = require('../strategies/loginStrategies');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const serviceError = (status, publicMessage, detalles=[]) => Object.assign(new Error(publicMessage), {status, publicMessage, detalles});
function requireObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw serviceError(400,'El cuerpo de la solicitud debe ser un objeto',['body']);
}
function cleanEmail(value) {
  if (typeof value !== 'string') throw serviceError(400,'Correo obligatorio y debe ser texto',['correo']);
  const correo=value.trim().toLowerCase();
  if (correo.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo))
    throw serviceError(400,'Correo inválido',['correo']);
  return correo;
}
function validatePassword(password) {
  return typeof password === 'string' && password.length >= 8 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
}
function validateVerificationCode(codigo) {
  if(typeof codigo!=='string'||!/^\d{6}$/.test(codigo))
    throw serviceError(400,'El código debe contener seis dígitos',['codigo']);
}
function issueJwt(account) {
  return jwt.sign({sub:String(account.id),correo:account.correo},process.env.JWT_SECRET,
    {algorithm:'HS256',expiresIn:process.env.JWT_EXPIRES_IN || '2h'});
}
async function sendCode(correo,codigo) {
  return emailjs.send(process.env.EMAILJS_SERVICE_ID,process.env.EMAILJS_TEMPLATE_ID,
    {to_email:correo,codigo}, {publicKey:process.env.EMAILJS_PUBLIC_KEY,privateKey:process.env.EMAILJS_PRIVATE_KEY});
}
function oauthConfig(provider) {
  const config = provider === 'google'
    ? {clientId:process.env.GOOGLE_CLIENT_ID,clientSecret:process.env.GOOGLE_CLIENT_SECRET,callbackUrl:process.env.GOOGLE_CALLBACK_URL}
    : {clientId:process.env.FACEBOOK_APP_ID,clientSecret:process.env.FACEBOOK_APP_SECRET,callbackUrl:process.env.FACEBOOK_CALLBACK_URL};
  if (!config.clientId || !config.clientSecret || !config.callbackUrl)
    throw serviceError(503, `OAuth de ${provider} no está configurado`);
  return config;
}
async function startOAuth(provider) {
  const config = oauthConfig(provider);
  const state = crypto.randomBytes(32).toString('hex');
  await getPool().query("INSERT INTO authentication.oauth_states(state,provider,expires_at) VALUES($1,$2,NOW()+INTERVAL '10 minutes')",[state,provider]);
  if (provider === 'google') {
    return new OAuth2Client(config.clientId,config.clientSecret,config.callbackUrl).generateAuthUrl({
      access_type:'online',scope:['openid','email','profile'],state,prompt:'select_account'
    });
  }
  const url = new URL(`https://www.facebook.com/${process.env.FACEBOOK_GRAPH_VERSION || 'v24.0'}/dialog/oauth`);
  url.search = new URLSearchParams({client_id:config.clientId,redirect_uri:config.callbackUrl,state,scope:'email,public_profile'}).toString();
  return url.toString();
}
async function consumeOAuthState(provider,state) {
  if (typeof state !== 'string' || !state) throw serviceError(401,'Estado OAuth inválido o vencido');
  const {rowCount} = await getPool().query(
    'DELETE FROM authentication.oauth_states WHERE state=$1 AND provider=$2 AND expires_at>NOW()',
    [state,provider]
  );
  if (!rowCount) throw serviceError(401,'Estado OAuth inválido o vencido');
}
async function getOAuthProfile(provider,code) {
  const config = oauthConfig(provider);
  if (provider === 'google') {
    const client = new OAuth2Client(config.clientId,config.clientSecret,config.callbackUrl);
    let tokens;
    try {
      ({tokens} = await client.getToken(code));
    } catch (error) {
      if (error?.response?.status === 401 || error?.response?.data?.error === 'invalid_client')
        throw serviceError(401,'Google rechazó las credenciales OAuth. Revisa el Client Secret configurado');
      throw error;
    }
    if (!tokens.id_token) throw serviceError(401,'Google no devolvió un token de identidad');
    const ticket = await client.verifyIdToken({idToken:tokens.id_token,audience:config.clientId});
    const profile = ticket.getPayload();
    if (!profile?.sub || !profile.email || !profile.email_verified)
      throw serviceError(401,'La cuenta de Google no tiene un correo verificado');
    return {providerId:profile.sub,correo:cleanEmail(profile.email),nombre:profile.name || profile.email};
  }
  const version = process.env.FACEBOOK_GRAPH_VERSION || 'v24.0';
  const tokenUrl = new URL(`https://graph.facebook.com/${version}/oauth/access_token`);
  tokenUrl.search = new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,redirect_uri:config.callbackUrl,code}).toString();
  const tokenResponse = await fetch(tokenUrl);
  const tokenData = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenData.access_token) throw serviceError(401,'Facebook rechazó el código de autorización');
  const profileUrl = new URL(`https://graph.facebook.com/${version}/me`);
  profileUrl.search = new URLSearchParams({fields:'id,name,email',access_token:tokenData.access_token}).toString();
  const profileResponse = await fetch(profileUrl);
  const profile = await profileResponse.json();
  if (!profileResponse.ok || !profile.id || !profile.email)
    throw serviceError(401,'Facebook no proporcionó un correo para esta cuenta');
  return {providerId:profile.id,correo:cleanEmail(profile.email),nombre:profile.name || profile.email};
}
async function findOrCreateOAuthAccount(provider,profile) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const linked = await client.query(`SELECT a.id,a.correo FROM authentication.oauth_identities i
      JOIN authentication.accounts a ON a.id=i.account_id WHERE i.provider=$1 AND i.provider_user_id=$2 FOR UPDATE OF a`,
    [provider,profile.providerId]);
    if (linked.rows[0]) {
      await client.query('COMMIT');
      return linked.rows[0];
    }
    const found = await client.query('SELECT id,correo FROM authentication.accounts WHERE correo=$1 FOR UPDATE',[profile.correo]);
    let account = found.rows[0];
    if (account) {
      await client.query('UPDATE authentication.accounts SET verificado=true WHERE id=$1',[account.id]);
    } else {
      const created = await client.query(`INSERT INTO authentication.accounts(nombre,correo,verificado)
        VALUES($1,$2,true) RETURNING id,correo`,[profile.nombre,profile.correo]);
      account = created.rows[0];
    }
    await client.query('INSERT INTO authentication.oauth_identities(account_id,provider,provider_user_id) VALUES($1,$2,$3)',
      [account.id,provider,profile.providerId]);
    await client.query('COMMIT');
    return account;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
function validateOAuthCallback({code,error}) {
  if (error === 'access_denied') throw serviceError(400,'Autenticación OAuth cancelada por el usuario');
  if (error) throw serviceError(400,'El proveedor rechazó la autenticación');
  if (typeof code !== 'string' || !code) throw serviceError(400,'El proveedor no devolvió un código de autorización');
}
async function completeOAuth(provider,{code,state,error}) {
  await consumeOAuthState(provider,state);
  validateOAuthCallback({code,error});
  const profile = await getOAuthProfile(provider,code);
  const account = await findOrCreateOAuthAccount(provider,profile);
  const oneTimeCode = crypto.randomBytes(32).toString('hex');
  await getPool().query("INSERT INTO authentication.oauth_codes(code_hash,account_id,expires_at) VALUES($1,$2,NOW()+INTERVAL '5 minutes')",
    [hash(oneTimeCode),account.id]);
  let redirect;
  try { redirect = new URL(process.env.APP_REDIRECT_URL); }
  catch (_) { throw serviceError(503,'APP_REDIRECT_URL no está configurada correctamente'); }
  redirect.searchParams.set('codigo',oneTimeCode);
  return redirect.toString();
}
async function exchangeOAuthCode(code) {
  if (typeof code !== 'string' || !code) throw serviceError(400,'Código OAuth requerido');
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const {rows} = await client.query(`UPDATE authentication.oauth_codes SET used=true
      WHERE code_hash=$1 AND used=false AND expires_at>NOW() RETURNING account_id`,[hash(code)]);
    if (!rows[0]) throw serviceError(400,'Código OAuth inválido, vencido o ya utilizado');
    const account = await client.query('SELECT id,correo FROM authentication.accounts WHERE id=$1',[rows[0].account_id]);
    if (!account.rows[0]) throw serviceError(401,'Cuenta OAuth no encontrada');
    await client.query('COMMIT');
    return {token:issueJwt(account.rows[0]),tipo:'Bearer'};
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
async function register(data) {
  requireObject(data);
  const correo=cleanEmail(data.correo);
  if(typeof data.nombre!=='string')throw serviceError(400,'Nombre obligatorio y debe ser texto',['nombre']);
  const nombre=data.nombre.trim();
  if (!nombre || nombre.length>120) throw serviceError(400,'Nombre obligatorio (máximo 120 caracteres)',['nombre']);
  const password=data.password;
  if (!validatePassword(password)) throw serviceError(400,'La contraseña requiere 8 caracteres, mayúscula, minúscula y número',['password']);
  const client=await getPool().connect();
  try {
    await client.query('BEGIN');
    const {rows}=await client.query('INSERT INTO authentication.accounts(nombre,correo,password_hash) VALUES($1,$2,$3) RETURNING id',
      [nombre,correo,await bcrypt.hash(password,12)]);
    const codigo=crypto.randomInt(100000,1000000).toString();
    await client.query('INSERT INTO authentication.verification_codes(account_id,code_hash,expires_at) VALUES($1,$2,NOW()+INTERVAL \'15 minutes\')',[rows[0].id,hash(codigo)]);
    await client.query('COMMIT');
    try { await sendCode(correo,codigo); }
    catch (e) {
      console.error('EmailJS:',e.message);
      throw serviceError(503,'La cuenta se creó, pero no fue posible enviar el código. Configure EmailJS y solicite un reenvío.');
    }
    return {mensaje:'Cuenta creada. Si el correo no llegó, solicite reenvío.'};
  } catch(e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
}
async function verify(data) {
  requireObject(data);
  const {correo,codigo}=data;
  const email=cleanEmail(correo);
  validateVerificationCode(codigo);
  const client=await getPool().connect();
  try {
    await client.query('BEGIN');
    const {rows}=await client.query(`SELECT v.id,v.code_hash,v.attempts,(v.expires_at>NOW()) AS vigente,a.id account_id
      FROM authentication.verification_codes v JOIN authentication.accounts a ON a.id=v.account_id
      WHERE a.correo=$1 AND v.used=false ORDER BY v.id DESC LIMIT 1 FOR UPDATE`,[email]);
    const v=rows[0];
    if (!v || !v.vigente || v.attempts>=5) throw Object.assign(new Error(),{status:400,publicMessage:'Código inválido o vencido'});
    if (hash(String(codigo||''))!==v.code_hash) {
      await client.query('UPDATE authentication.verification_codes SET attempts=attempts+1 WHERE id=$1',[v.id]);
      await client.query('COMMIT');
      throw Object.assign(new Error(),{status:400,publicMessage:'Código inválido o vencido'});
    }
    await client.query('UPDATE authentication.verification_codes SET used=true WHERE id=$1',[v.id]);
    await client.query('UPDATE authentication.accounts SET verificado=true WHERE id=$1',[v.account_id]);
    await client.query('COMMIT'); return {mensaje:'Correo verificado'};
  } catch(e) { try { await client.query('ROLLBACK'); } catch(_){} throw e; } finally {client.release();}
}
async function resend(correo) {
  correo=cleanEmail(correo);
  const {rows}=await getPool().query('SELECT id,verificado FROM authentication.accounts WHERE correo=$1',[correo]);
  if (!rows[0]) return {mensaje:'Si la cuenta existe y está pendiente, se enviará un nuevo código'};
  if (rows[0].verificado) return {mensaje:'La cuenta ya está verificada'};
  const codigo=crypto.randomInt(100000,1000000).toString();
  await getPool().query('UPDATE authentication.verification_codes SET used=true WHERE account_id=$1 AND used=false',[rows[0].id]);
  await getPool().query('INSERT INTO authentication.verification_codes(account_id,code_hash,expires_at) VALUES($1,$2,NOW()+INTERVAL \'15 minutes\')',[rows[0].id,hash(codigo)]);
  try {await sendCode(correo,codigo);} catch(e) {console.error('EmailJS:',e.message); throw Object.assign(new Error(),{status:503,publicMessage:'No fue posible enviar el correo. Puede intentar reenviar.'});}
  return {mensaje:'Código reenviado'};
}
async function login(data) {
  requireObject(data);
  const correo=cleanEmail(data.correo);
  if(typeof data.password!=='string'||!data.password)
    throw serviceError(400,'Contraseña obligatoria y debe ser texto',['password']);
  const account=await LoginStrategyFactory.create('email').authenticate({correo,password:data.password});
  return {token:issueJwt(account),tipo:'Bearer'};
}
module.exports={register,verify,resend,login,issueJwt,hash,startOAuth,completeOAuth,exchangeOAuthCode,validateOAuthCallback};

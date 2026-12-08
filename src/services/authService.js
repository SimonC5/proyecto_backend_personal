const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const emailjs = require('@emailjs/nodejs');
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
// Direcciones a las que se permite volver después de OAuth (la app móvil o la página de resultado).
// APP_REDIRECT_URL es la predeterminada; APP_REDIRECT_ALLOWLIST agrega prefijos separados por comas
// (por ejemplo appmobile:// para la app instalada o exp:// para probar con Expo Go).
// Siempre se permiten la app instalada, Expo Go y la app web local; APP_REDIRECT_ALLOWLIST agrega otras (p. ej. Vercel).
const DEFAULT_ALLOWLIST = 'appmobile://,exp://,http://localhost:8081,http://localhost:19006';
function allowedRedirects() {
  return [process.env.APP_REDIRECT_URL, ...DEFAULT_ALLOWLIST.split(','), ...(process.env.APP_REDIRECT_ALLOWLIST || '').split(',')]
    .map(v => (v || '').trim()).filter(Boolean);
}
// http(s): mismo origen exacto (evita http://localhost:8081.atacante.com) y ruta con el mismo prefijo.
// Esquemas propios de la app (appmobile://, exp://): prefijo de texto.
function redirectMatches(target,prefix) {
  if (target === prefix) return true;
  if (/^https?:\/\//i.test(prefix)) {
    try {
      const t = new URL(target), p = new URL(prefix);
      return t.origin === p.origin && t.pathname.startsWith(p.pathname);
    } catch (_) { return false; }
  }
  return target.startsWith(prefix);
}
// La app web en desarrollo puede abrirse en otro puerto (8082, 19006...) o como 127.0.0.1.
// Se acepta cualquier puerto, pero solo en el propio equipo: http y host local exacto.
const LOCAL_HOSTS = new Set(['localhost','127.0.0.1','[::1]']);
function isLocalDevRedirect(target) {
  try {
    const u = new URL(target);
    return u.protocol === 'http:' && LOCAL_HOSTS.has(u.hostname) && !u.username && !u.password;
  } catch (_) { return false; }
}
function resolveRedirect(requested) {
  const fallback = process.env.APP_REDIRECT_URL;
  const target = requested === undefined || requested === '' ? fallback : requested;
  if (typeof target !== 'string' || target.length > 500) throw serviceError(400,'redirect_uri inválida',['redirect_uri']);
  try { new URL(target); } catch (_) {
    if (target === fallback) throw serviceError(503,'APP_REDIRECT_URL no está configurada correctamente');
    throw serviceError(400,'redirect_uri inválida',['redirect_uri']);
  }
  if (!isLocalDevRedirect(target) && !allowedRedirects().some(prefix => redirectMatches(target,prefix)))
    throw serviceError(400,'redirect_uri no está permitida. Agrégala a APP_REDIRECT_ALLOWLIST',['redirect_uri']);
  return target;
}
function withParams(base,params) {
  const url = new URL(base);
  for (const [k,v] of Object.entries(params)) url.searchParams.set(k,v);
  return url.toString();
}
async function startOAuth(provider,requestedRedirect) {
  if (!LoginStrategyFactory.isOAuth(provider)) throw serviceError(404,'Proveedor OAuth no soportado');
  const strategy = LoginStrategyFactory.create(provider);
  strategy.config; // valida credenciales antes de guardar el estado
  const redirectUri = resolveRedirect(requestedRedirect);
  const state = crypto.randomBytes(32).toString('hex');
  await getPool().query("INSERT INTO authentication.oauth_states(state,provider,redirect_uri,expires_at) VALUES($1,$2,$3,NOW()+INTERVAL '10 minutes')",[state,provider,redirectUri]);
  return {url:strategy.authorizationUrl(state),redirectUri};
}
/**
 * Consume el state (un solo uso, 10 minutos). Si el proveedor o el navegador repiten la misma vuelta
 * (Facebook y algunos navegadores lo hacen), se devuelve el mismo resultado de la primera vez en lugar
 * de un error, para que el usuario termine en la app.
 */
async function consumeOAuthState(provider,state) {
  if (typeof state !== 'string' || !state) throw serviceError(401,'Estado OAuth inválido o vencido');
  const {rows} = await getPool().query(
    `UPDATE authentication.oauth_states SET used_at=NOW()
     WHERE state=$1 AND provider=$2 AND expires_at>NOW() AND used_at IS NULL RETURNING redirect_uri`,
    [state,provider]
  );
  if (rows[0]) return {redirectUri:rows[0].redirect_uri || process.env.APP_REDIRECT_URL};
  for (let i=0;i<20;i++) {
    const prev = await getPool().query(
      `SELECT result_url FROM authentication.oauth_states
       WHERE state=$1 AND provider=$2 AND used_at>NOW()-INTERVAL '2 minutes'`,[state,provider]);
    if (!prev.rows[0]) break;
    if (prev.rows[0].result_url) return {replayUrl:prev.rows[0].result_url};
    await new Promise(r=>setTimeout(r,500));
  }
  throw serviceError(401,'Estado OAuth inválido o vencido');
}
async function saveOAuthResult(state,url) {
  try { await getPool().query('UPDATE authentication.oauth_states SET result_url=$1 WHERE state=$2',[url,state]); }
  catch (e) { console.error('OAuth: no se guardó el resultado',e.message); }
  return url;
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
    // Si ya existe una cuenta con el mismo correo se vincula (no se duplica).
    const found = await client.query('SELECT id,correo FROM authentication.accounts WHERE correo=$1 FOR UPDATE',[profile.correo]);
    let account = found.rows[0];
    if (account) {
      await client.query('UPDATE authentication.accounts SET verificado=true WHERE id=$1',[account.id]);
    } else {
      const created = await client.query(`INSERT INTO authentication.accounts(nombre,correo,verificado)
        VALUES($1,$2,true) RETURNING id,correo`,[profile.nombre.slice(0,120),profile.correo]);
      account = created.rows[0];
    }
    await client.query(`INSERT INTO authentication.oauth_identities(account_id,provider,provider_user_id) VALUES($1,$2,$3)
      ON CONFLICT (account_id,provider) DO UPDATE SET provider_user_id=EXCLUDED.provider_user_id`,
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
/**
 * Completa el flujo: valida el state, canjea el código con la estrategia del proveedor, crea o vincula
 * la cuenta y redirige con un código de un solo uso (el JWT nunca viaja en la URL).
 * Si el usuario cancela o el proveedor falla, se vuelve a la app con ?error=... para que lo muestre.
 */
async function completeOAuth(provider,{code,state,error}) {
  if (!LoginStrategyFactory.isOAuth(provider)) throw serviceError(404,'Proveedor OAuth no soportado');
  const {redirectUri,replayUrl} = await consumeOAuthState(provider,state);
  if (replayUrl) return replayUrl;
  if (!redirectUri) throw serviceError(503,'APP_REDIRECT_URL no está configurada correctamente');
  try {
    validateOAuthCallback({code,error});
    const profile = await LoginStrategyFactory.create(provider).authenticate({code});
    profile.correo = cleanEmail(profile.correo);
    const account = await findOrCreateOAuthAccount(provider,profile);
    const oneTimeCode = crypto.randomBytes(32).toString('hex');
    await getPool().query("INSERT INTO authentication.oauth_codes(code_hash,account_id,expires_at) VALUES($1,$2,NOW()+INTERVAL '5 minutes')",
      [hash(oneTimeCode),account.id]);
    return saveOAuthResult(state,withParams(redirectUri,{codigo:oneTimeCode}));
  } catch (e) {
    if (!e.publicMessage || (e.status || 500) >= 500) console.error('OAuth:',e);
    const mensaje = e.publicMessage && (e.status || 500) < 500 ? e.publicMessage : 'No fue posible completar el ingreso externo';
    return saveOAuthResult(state,withParams(redirectUri,{error:mensaje}));
  }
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
module.exports={withParams,register,verify,resend,login,issueJwt,hash,startOAuth,completeOAuth,exchangeOAuthCode,validateOAuthCallback,resolveRedirect};

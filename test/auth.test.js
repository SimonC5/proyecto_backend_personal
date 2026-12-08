const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'local-test-secret-not-for-production';
process.env.GOOGLE_CLIENT_ID = '';
process.env.GOOGLE_CLIENT_SECRET = '';
process.env.GOOGLE_CALLBACK_URL = '';

const jwt = require('jsonwebtoken');
const auth = require('../src/middleware/auth');
const {errorHandler} = require('../src/middleware/errors');
const {issueJwt,register,verify,resend,login,startOAuth,exchangeOAuthCode,validateOAuthCallback} = require('../src/services/authService');

function authorize(token) {
  let nextCalled = false;
  let statusCode;
  const response = {
    status(code) { statusCode = code; return this; },
    json() { return this; }
  };
  auth({headers:token ? {authorization:`Bearer ${token}`} : {}},response,()=>{nextCalled=true;});
  return {nextCalled,statusCode};
}

test('emite un JWT que acepta el middleware de autenticación', () => {
  const token = issueJwt({id:42,correo:'prueba@example.test'});
  assert.equal(jwt.verify(token,process.env.JWT_SECRET).sub,'42');
  assert.equal(authorize(token).nextCalled,true);
});

test('rechaza solicitudes sin token y tokens vencidos', () => {
  const expired = jwt.sign({sub:'42'},process.env.JWT_SECRET,{expiresIn:-1});
  assert.equal(authorize().statusCode,401);
  assert.equal(authorize(expired).statusCode,401);
});

test('rechaza datos de registro inválidos antes de conectarse a la base de datos', async () => {
  await assert.rejects(register({correo:'no-es-correo',nombre:'Prueba',password:'Password123'}),{status:400});
  await assert.rejects(register({correo:'prueba@example.test',nombre:'Prueba',password:'debil'}),{status:400});
  await assert.rejects(register({correo:' prueba@example.test ',nombre:123,password:'Password123'}),{status:400,detalles:['nombre']});
  await assert.rejects(register({correo:' prueba@example.test ',nombre:'a'.repeat(121),password:'Password123'}),{status:400,detalles:['nombre']});
  await assert.rejects(register(null),{status:400,detalles:['body']});
});

test('valida correo, contraseña y código antes de consultar la base de datos', async () => {
  await assert.rejects(login({correo:'invalido',password:'Password123'}),{status:400,detalles:['correo']});
  await assert.rejects(login({correo:'prueba@example.test',password:''}),{status:400,detalles:['password']});
  await assert.rejects(verify({correo:'prueba@example.test',codigo:123456}),{status:400,detalles:['codigo']});
  await assert.rejects(verify(null),{status:400,detalles:['body']});
  await assert.rejects(resend('correo-invalido'),{status:400,detalles:['correo']});
});

test('devuelve errores claros si OAuth no está configurado o el código está vacío', async () => {
  await assert.rejects(startOAuth('google'),{status:503});
  await assert.rejects(exchangeOAuthCode(''),{status:400});
  assert.throws(()=>validateOAuthCallback({error:'access_denied'}),{status:400,publicMessage:'Autenticación OAuth cancelada por el usuario'});
  assert.throws(()=>validateOAuthCallback({error:'server_error'}),{status:400,publicMessage:'El proveedor rechazó la autenticación'});
});

test('convierte duplicados y relaciones inválidas de PostgreSQL en 409', () => {
  for (const code of ['23505','23503']) {
    let statusCode;
    const response = {status(code){statusCode=code;return this;},json(){return this;}};
    const originalError = console.error;
    console.error = () => {};
    try { errorHandler({code},{},response,()=>{}); }
    finally { console.error = originalError; }
    assert.equal(statusCode,409);
  }
});
test('la fábrica de estrategias entrega una estrategia por método de ingreso', () => {
  const {LoginStrategyFactory,EmailLoginStrategy,GoogleLoginStrategy,FacebookLoginStrategy} = require('../src/strategies/loginStrategies');
  assert.ok(LoginStrategyFactory.create('email') instanceof EmailLoginStrategy);
  assert.ok(LoginStrategyFactory.create('google') instanceof GoogleLoginStrategy);
  assert.ok(LoginStrategyFactory.create('facebook') instanceof FacebookLoginStrategy);
  assert.throws(()=>LoginStrategyFactory.create('twitter'),{status:400});
  assert.throws(()=>LoginStrategyFactory.create('facebook').config,{status:503});
});

test('solo permite volver a direcciones autorizadas después de OAuth', () => {
  const {resolveRedirect} = require('../src/services/authService');
  process.env.APP_REDIRECT_URL = 'https://auth.example.test/api/auth/oauth/resultado';
  process.env.APP_REDIRECT_ALLOWLIST = 'appmobile://,exp://,http://localhost:8081';
  assert.equal(resolveRedirect(undefined),process.env.APP_REDIRECT_URL);
  assert.equal(resolveRedirect('appmobile://oauth-callback'),'appmobile://oauth-callback');
  assert.equal(resolveRedirect('exp://192.168.1.5:8081/--/oauth-callback'),'exp://192.168.1.5:8081/--/oauth-callback');
  assert.throws(()=>resolveRedirect('https://atacante.example/robar'),{status:400,detalles:['redirect_uri']});
  assert.throws(()=>resolveRedirect('no es url'),{status:400});
  assert.equal(resolveRedirect('http://localhost:8081/oauth-callback'),'http://localhost:8081/oauth-callback');
  assert.throws(()=>resolveRedirect('http://localhost:8081.atacante.com/oauth-callback'),{status:400});
  assert.equal(resolveRedirect('http://localhost:8082/oauth-callback'),'http://localhost:8082/oauth-callback');
  assert.equal(resolveRedirect('http://127.0.0.1:8081/oauth-callback'),'http://127.0.0.1:8081/oauth-callback');
  assert.throws(()=>resolveRedirect('https://localhost.atacante.com/oauth-callback'),{status:400});
  assert.throws(()=>resolveRedirect('http://usuario@atacante.com:8082/oauth-callback'),{status:400});
});

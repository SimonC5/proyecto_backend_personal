const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'local-test-secret-not-for-production';

const jwt = require('jsonwebtoken');
const auth = require('../src/middleware/auth');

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

test('acepta un JWT firmado con el secreto compartido', () => {
  const token = jwt.sign({sub:'42',correo:'prueba@example.test'},process.env.JWT_SECRET,{algorithm:'HS256'});
  assert.equal(authorize(token).nextCalled,true);
});

test('rechaza solicitudes sin token y tokens vencidos', () => {
  const expired = jwt.sign({sub:'42'},process.env.JWT_SECRET,{expiresIn:-1});
  assert.equal(authorize().statusCode,401);
  assert.equal(authorize(expired).statusCode,401);
});
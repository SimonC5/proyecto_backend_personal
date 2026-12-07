const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const {Writable} = require('node:stream');
const {once} = require('node:events');
process.env.GESTION_TIMEOUT_MS = '10000';
const {generarReporte} = require('../src/services/reportService');
const reportController = require('../src/controllers/reportController');
const {errorHandler} = require('../src/middleware/errors');
const {validarDatos} = require('../src/clients/gestionClient');
// Ejecuta el controlador y, si falla, el manejador central de errores (como lo hace Express).
async function runController(req,res){await reportController.people(req,res,error=>errorHandler(error,req,res,()=>{}));}

test('genera un PDF y reenvía el JWT al servicio de gestión', async t => {
  let receivedPath;
  let receivedAuthorization;
  const server = http.createServer((request,response) => {
    receivedPath = request.url;
    receivedAuthorization = request.headers.authorization;
    response.writeHead(200,{'Content-Type':'application/json'});
    response.end(JSON.stringify([{
      nombre:'Ana',apellido:'Prueba',fecha_nacimiento:'1990-01-01',edad:36,ciudad:'Bogotá',telefonos:[],perfiles:[]
    }]));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise((resolve,reject) => server.close(error => error ? reject(error) : resolve())));
  process.env.GESTION_URL = `http://127.0.0.1:${server.address().port}`;

  const chunks = [];
  const output = new Writable({write(chunk,_encoding,callback){chunks.push(Buffer.from(chunk));callback();}});
  output.headers = {};
  output.setHeader = (name,value) => { output.headers[name] = value; };
  const finished = once(output,'finish');
  await generarReporte('jwt-de-prueba','prueba@example.test',output);
  await finished;

  const pdf = Buffer.concat(chunks);
  assert.equal(receivedPath,'/api/usuarios/reporte');
  assert.equal(receivedAuthorization,'Bearer jwt-de-prueba');
  assert.equal(output.headers['Content-Type'],'application/pdf');
  assert.equal(pdf.subarray(0,4).toString(),'%PDF');
});

test('responde 502 con un error claro cuando gestión no está disponible', async () => {
  process.env.GESTION_URL = 'http://127.0.0.1:0';
  const response = {
    headersSent:false,
    status(code){this.statusCode=code;return this;},
    json(body){this.body=body;return this;}
  };
  const originalError = console.error;
  console.error = () => {};
  try {
    await runController({headers:{authorization:'Bearer test'},user:{correo:'prueba@example.test'}},response);
  } finally {
    console.error = originalError;
  }
  assert.equal(response.statusCode,502);
  assert.equal(response.body.error,'El servicio de gestión no está disponible');
});

test('responde 504 cuando gestión excede el timeout', async t => {
  const server = http.createServer((_request,response) => {
    setTimeout(() => {
      if(!response.destroyed)response.end('[]');
    },1000);
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise((resolve,reject) => server.close(error => error ? reject(error) : resolve())));
  process.env.GESTION_URL = `http://127.0.0.1:${server.address().port}`;
  const originalTimeout = process.env.GESTION_TIMEOUT_MS;
  process.env.GESTION_TIMEOUT_MS = '500';
  const response = {
    headersSent:false,
    status(code){this.statusCode=code;return this;},
    json(body){this.body=body;return this;}
  };
  const originalError = console.error;
  console.error = () => {};
  try {
    await runController({headers:{authorization:'Bearer token'},user:{correo:'prueba@example.test'}},response);
  } finally {
    console.error = originalError;
    process.env.GESTION_TIMEOUT_MS = originalTimeout;
  }
  assert.equal(response.statusCode,504);
  assert.equal(response.body.error,'El servicio de gestión no está disponible');
});

test('crea páginas adicionales cuando el reporte supera una hoja', async t => {
  const people = Array.from({length:60},(_,index) => ({
    nombre:`Persona${index}`,apellido:'Prueba',fecha_nacimiento:'1990-01-01',edad:36,ciudad:'Bogotá',telefonos:[],perfiles:[]
  }));
  const server = http.createServer((_request,response) => {
    response.writeHead(200,{'Content-Type':'application/json'});
    response.end(JSON.stringify(people));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise((resolve,reject) => server.close(error => error ? reject(error) : resolve())));
  process.env.GESTION_URL = `http://127.0.0.1:${server.address().port}`;

  const chunks = [];
  const output = new Writable({write(chunk,_encoding,callback){chunks.push(Buffer.from(chunk));callback();}});
  output.setHeader = () => {};
  const finished = once(output,'finish');
  await generarReporte('jwt-de-prueba','prueba@example.test',output);
  await finished;

  const pageCount = (Buffer.concat(chunks).toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
  assert.ok(pageCount > 1,`Se esperaban varias páginas y se encontraron ${pageCount}`);
});
test('rechaza con 502 los datos incompletos de gestión', () => {
  assert.deepEqual(validarDatos([]),[]);
  assert.throws(()=>validarDatos({}),{status:502});
  assert.throws(()=>validarDatos([{nombre:'Ana'}]),{status:502,publicMessage:'Gestión devolvió datos incompletos (registro 1)'});
});

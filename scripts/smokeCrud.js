const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');

const root = path.resolve(__dirname,'..');
const serviceDirectory = path.join(root,'srv-gestion');
const serviceRequire = createRequire(path.join(serviceDirectory,'package.json'));
const dotenv = serviceRequire('dotenv');
const jwt = serviceRequire('jsonwebtoken');
const {Client} = serviceRequire('pg');
const env = dotenv.parse(fs.readFileSync(path.join(serviceDirectory,'.env')));
const baseUrl = process.env.GESTION_URL || 'http://localhost:3000';
let personId;
let phoneId;
let networkId;

function assertStatus(result,expected,operation) {
  if (result.status !== expected) {
    throw new Error(`${operation} devolvió HTTP ${result.status}: ${result.data?.error || 'respuesta inesperada'}`);
  }
}

async function request(token,route,method='GET',body) {
  const response = await fetch(`${baseUrl}/api${route}`,{
    method,
    headers:{authorization:`Bearer ${token}`,'Content-Type':'application/json'},
    ...(body ? {body:JSON.stringify(body)} : {})
  });
  const data = await response.json();
  return {status:response.status,data};
}

async function cleanup() {
  if (!env.DATABASE_URL || (!personId && !networkId)) return;
  const client = new Client({connectionString:env.DATABASE_URL});
  await client.connect();
  try {
    if (personId) {
      await client.query('DELETE FROM personal_management.perfil_social WHERE usuario_id=$1',[personId]);
      await client.query('DELETE FROM personal_management.telefono WHERE usuario_id=$1',[personId]);
      await client.query('DELETE FROM personal_management.usuario WHERE id=$1',[personId]);
    }
    if (networkId) {
      await client.query('DELETE FROM personal_management.perfil_social WHERE red_social_id=$1',[networkId]);
      await client.query('DELETE FROM personal_management.red_social WHERE id=$1',[networkId]);
    }
  } finally {
    await client.end();
  }
}

async function smokeCrud() {
  if (!env.DATABASE_URL || !env.JWT_SECRET || /CAMBIE|EL_MISMO|SECRET_ALEATORIO/i.test(env.JWT_SECRET)) {
    throw new Error('Configura DATABASE_URL y JWT_SECRET válidos en srv-gestion/.env');
  }
  const token = jwt.sign({sub:'crud-smoke-test',correo:'smoke@example.test'},env.JWT_SECRET,{expiresIn:'5m'});

  try {
    let result = await request(token,'/usuarios','POST',{
      nombre:'Prueba temporal',apellido:'CRUD',fecha_nacimiento:'1995-05-05',ciudad:'Bogotá'
    });
    assertStatus(result,201,'Crear persona');
    personId = result.data.id;

    result = await request(token,`/usuarios/${personId}`);
    assertStatus(result,200,'Consultar persona');
    if (result.data.nombre !== 'Prueba temporal') throw new Error('La persona creada no coincide');

    result = await request(token,'/usuarios');
    assertStatus(result,200,'Listar personas');
    if (!result.data.some(person => person.id === personId)) throw new Error('La persona no aparece en el listado');

    result = await request(token,`/usuarios/${personId}`,'PUT',{
      nombre:'Prueba actualizada',apellido:'CRUD',fecha_nacimiento:'1995-05-05',ciudad:'Cali'
    });
    assertStatus(result,200,'Actualizar persona');

    result = await request(token,'/telefonos','POST',{
      usuario_id:personId,numero:'3001234567',tipo:'Celular',activo:true
    });
    assertStatus(result,201,'Crear teléfono');
    phoneId = result.data.id;

    result = await request(token,`/telefonos/usuario/${personId}`);
    assertStatus(result,200,'Consultar teléfonos');
    if (!result.data.some(phone => phone.id === phoneId)) throw new Error('El teléfono no aparece en la consulta');

    result = await request(token,`/telefonos/${phoneId}`,'PUT',{
      numero:'3007654321',tipo:'Trabajo',activo:false
    });
    assertStatus(result,200,'Actualizar teléfono');
    if (result.data.activo !== false) throw new Error('No se actualizó el estado del teléfono');

    result = await request(token,`/telefonos/${phoneId}`,'DELETE');
    assertStatus(result,200,'Eliminar teléfono');
    phoneId = null;

    const networkName = `Prueba-${Date.now()}`;
    result = await request(token,'/redes-sociales','POST',{nombre:networkName});
    assertStatus(result,201,'Crear red social');
    networkId = result.data.id;

    result = await request(token,'/redes-sociales');
    assertStatus(result,200,'Listar redes sociales');
    if (!result.data.some(network => network.id === networkId)) throw new Error('La red no aparece en el listado');

    result = await request(token,`/redes-sociales/${networkId}`,'PUT',{nombre:`${networkName}-editada`});
    assertStatus(result,200,'Actualizar red social');

    result = await request(token,'/perfiles-sociales','POST',{
      red_social_id:networkId,usuario_id:personId,url_perfil:'https://example.test/prueba'
    });
    assertStatus(result,201,'Crear perfil social');

    result = await request(token,`/perfiles-sociales/${networkId}/${personId}`,'PUT',{
      url_perfil:'https://example.test/actualizado'
    });
    assertStatus(result,200,'Actualizar perfil social');

    result = await request(token,`/perfiles-sociales/usuario/${personId}`);
    assertStatus(result,200,'Consultar perfiles sociales');
    if (!result.data.some(profile => profile.red_social_id === networkId)) throw new Error('El perfil no aparece en la consulta');

    result = await request(token,`/perfiles-sociales/${networkId}/${personId}`,'DELETE');
    assertStatus(result,200,'Eliminar perfil social');

    result = await request(token,`/redes-sociales/${networkId}`,'DELETE');
    assertStatus(result,200,'Eliminar red social');
    networkId = null;

    result = await request(token,`/usuarios/${personId}`,'DELETE');
    assertStatus(result,200,'Eliminar persona');

    console.log('CRUD de personas, teléfonos, redes y perfiles: OK');
  } finally {
    await cleanup();
  }
}

smokeCrud().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
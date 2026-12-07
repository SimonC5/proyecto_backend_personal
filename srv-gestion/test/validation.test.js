const test = require('node:test');
const assert = require('node:assert/strict');
const validation = require('../src/services/validation');

test('valida identificadores, campos obligatorios y fechas', () => {
  assert.equal(validation.id('12'),12);
  assert.throws(()=>validation.id('0'),{status:400});
  assert.throws(()=>validation.id('1e2'),{status:400,detalles:['id']});
  assert.throws(()=>validation.object(null),{status:400,detalles:['body']});
  assert.equal(validation.text('  Medellín  ','ciudad',100),'Medellín');
  assert.throws(()=>validation.text(' ','ciudad',100),{status:400});
  assert.throws(()=>validation.text(123,'ciudad',100),{status:400,detalles:['ciudad']});
  assert.throws(()=>validation.text('a'.repeat(101),'ciudad',100),{status:400,detalles:['ciudad']});
  assert.equal(validation.date('2000-01-15'),'2000-01-15');
  assert.throws(()=>validation.date('fecha-inválida'),{status:400});
  assert.throws(()=>validation.date('2000-02-30'),{status:400,detalles:['fecha_nacimiento']});
  assert.throws(()=>validation.date('2999-01-01'),{status:400,detalles:['fecha_nacimiento']});
});

test('valida teléfonos y URLs de perfiles sociales', () => {
  assert.equal(validation.phone('+573001234567'),'+573001234567');
  assert.throws(()=>validation.phone('abc'),{status:400});
  assert.throws(()=>validation.phone(3001234567),{status:400,detalles:['numero']});
  assert.throws(()=>validation.phone('123456'),{status:400,detalles:['numero']});
  assert.equal(validation.boolean(false),false);
  assert.equal(validation.boolean(undefined),true);
  assert.throws(()=>validation.boolean('false'),{status:400});
  assert.equal(validation.url('https://example.test/perfil'),'https://example.test/perfil');
  assert.throws(()=>validation.url('javascript:alert(1)'),{status:400});
  assert.throws(()=>validation.url(`https://example.test/${'a'.repeat(500)}`),{status:400,detalles:['url_perfil']});
  assert.throws(()=>validation.url(123),{status:400,detalles:['url_perfil']});
});
test('controla tipos de teléfono y rechaza campos calculados o desconocidos', () => {
  assert.equal(validation.tipo('Celular'),'Celular');
  assert.throws(()=>validation.tipo('Satelital'),{status:400,detalles:['tipo']});
  assert.throws(()=>validation.onlyFields({nombre:'a',edad:30},['nombre']),{status:400,detalles:['edad']});
  assert.throws(()=>validation.idField('x','usuario_id'),{status:400,detalles:['usuario_id']});
  const {Person}=require('../src/models/personModel');
  assert.throws(()=>new Person({nombre:'Ana',apellido:'P',fecha_nacimiento:'2000-01-01',ciudad:'X',estado:0}),{status:400,detalles:['estado']});
  assert.equal(new Person({nombre:'Ana',apellido:'P',fecha_nacimiento:'2000-01-01',ciudad:'X'}).values().length,4);
});

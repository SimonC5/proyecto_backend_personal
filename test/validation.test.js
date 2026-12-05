const test = require('node:test');
const assert = require('node:assert/strict');
const validation = require('../src/services/validation');

test('valida identificadores, campos obligatorios y fechas', () => {
  assert.equal(validation.id('12'),12);
  assert.throws(()=>validation.id('0'),{status:400});
  assert.equal(validation.text('  Medellín  ','ciudad',100),'Medellín');
  assert.throws(()=>validation.text(' ','ciudad',100),{status:400});
  assert.equal(validation.date('2000-01-15'),'2000-01-15');
  assert.throws(()=>validation.date('fecha-inválida'),{status:400});
});

test('valida teléfonos y URLs de perfiles sociales', () => {
  assert.equal(validation.phone('+573001234567'),'+573001234567');
  assert.throws(()=>validation.phone('abc'),{status:400});
  assert.equal(validation.boolean(false),false);
  assert.equal(validation.boolean(undefined),true);
  assert.throws(()=>validation.boolean('false'),{status:400});
  assert.equal(validation.url('https://example.test/perfil'),'https://example.test/perfil');
  assert.throws(()=>validation.url('javascript:alert(1)'),{status:400});
});
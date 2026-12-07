const tipos=['Celular','Fijo','Trabajo','Otro'];
function invalid(field,message){throw Object.assign(new Error(message),{status:400,publicMessage:message,detalles:[field]});}
function object(v){if(!v||typeof v!=='object'||Array.isArray(v))invalid('body','El cuerpo de la solicitud debe ser un objeto');return v;}
function id(v){const validNumber=typeof v==='number'&&Number.isSafeInteger(v)&&v>0;const validString=typeof v==='string'&&/^[1-9]\d*$/.test(v)&&Number.isSafeInteger(Number(v));if(!validNumber&&!validString)invalid('id','Identificador debe ser un entero positivo');return Number(v);}
function text(v,name,max){if(typeof v!=='string')invalid(name,`${name} debe ser texto`);const value=v.trim();if(!value||Array.from(value).length>max)invalid(name,`${name} es obligatorio y admite máximo ${max} caracteres`);return value;}
function date(v){if(typeof v!=='string'||! /^\d{4}-\d{2}-\d{2}$/.test(v))invalid('fecha_nacimiento','Fecha debe usar el formato YYYY-MM-DD');const d=new Date(`${v}T00:00:00.000Z`);if(Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==v||v>new Date().toISOString().slice(0,10))invalid('fecha_nacimiento','Fecha de nacimiento inválida o futura');return v;}
function phone(v){if(typeof v!=='string'||! /^\+?\d{7,15}$/.test(v))invalid('numero','Teléfono debe tener entre 7 y 15 dígitos');return v;}
function boolean(v,name='activo',defaultValue=true){if(v===undefined)return defaultValue;if(typeof v!=='boolean')invalid(name,`${name} debe ser booleano`);return v;}
function url(v){if(typeof v!=='string')invalid('url_perfil','La dirección debe ser una URL HTTP o HTTPS de máximo 500 caracteres');const value=v.trim();try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||!u.hostname||Array.from(value).length>500)throw new Error();return value;}catch(_){invalid('url_perfil','La dirección debe ser una URL HTTP o HTTPS de máximo 500 caracteres');}}
function tipo(v){if(!tipos.includes(v))invalid('tipo',`Tipo de teléfono inválido. Use: ${tipos.join(', ')}`);return v;}
function idField(v,name){try{return id(v);}catch(_){invalid(name,`${name} debe ser un entero positivo`);}}
// Rechaza campos calculados o de control (id, edad, estado...) y campos desconocidos.
function onlyFields(d,allowed){const extra=Object.keys(d).filter(k=>!allowed.includes(k));if(extra.length)throw Object.assign(new Error('Campos no permitidos'),{status:400,publicMessage:`Campos no permitidos: ${extra.join(', ')}`,detalles:extra});return d;}
module.exports={object,id,idField,text,date,phone,boolean,url,tipo,onlyFields,tipos};

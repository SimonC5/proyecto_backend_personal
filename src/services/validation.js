const tipos=['Celular','Fijo','Trabajo','Otro'];
function id(v){if(!Number.isInteger(Number(v))||Number(v)<=0)throw Object.assign(new Error(),{status:400,publicMessage:'Identificador inválido',detalles:['id']});return Number(v);}
function text(v,name,max){if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Object.assign(new Error(),{status:400,publicMessage:`${name} es obligatorio y admite máximo ${max} caracteres`,detalles:[name]});return v.trim();}
function date(v){const d=new Date(v);if(!v||Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==String(v).slice(0,10)||d>new Date())throw Object.assign(new Error(),{status:400,publicMessage:'Fecha de nacimiento inválida o futura',detalles:['fecha_nacimiento']});return String(v).slice(0,10);}
function phone(v){if(!/^\+?\d{7,15}$/.test(String(v||'')))throw Object.assign(new Error(),{status:400,publicMessage:'Teléfono debe tener entre 7 y 15 dígitos',detalles:['numero']});return v;}
function boolean(v,name='activo',defaultValue=true){if(v===undefined)return defaultValue;if(typeof v!=='boolean')throw Object.assign(new Error(),{status:400,publicMessage:`${name} debe ser booleano`,detalles:[name]});return v;}
function url(v){try{const u=new URL(v);if(!['http:','https:'].includes(u.protocol))throw 0;return v;}catch(_){throw Object.assign(new Error(),{status:400,publicMessage:'La dirección debe iniciar con http:// o https://',detalles:['url_perfil']});}}
module.exports={id,text,date,phone,boolean,url,tipos};

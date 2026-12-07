// Cliente HTTP hacia Gestión: la dirección viene de GESTION_URL y se controla demora/caída.
const axios=require('axios');
const fail=(status,publicMessage)=>Object.assign(new Error(publicMessage),{status,publicMessage,detalles:[]});
function config(){
  const base=(process.env.GESTION_URL||'').replace(/\/+$/,'');
  if(!base)throw fail(503,'GESTION_URL no está configurada');
  const timeout=Number(process.env.GESTION_TIMEOUT_MS||10000);
  if(!Number.isSafeInteger(timeout)||timeout<=0)throw fail(503,'GESTION_TIMEOUT_MS debe ser un entero positivo');
  return {base,timeout};
}
const camposPersona=['nombre','apellido','fecha_nacimiento','edad','ciudad','telefonos','perfiles'];
function validarDatos(data){
  if(!Array.isArray(data))throw fail(502,'Gestión devolvió datos con un formato inesperado');
  const incompleta=data.findIndex(p=>!p||typeof p!=='object'||camposPersona.some(c=>p[c]===undefined)||!Array.isArray(p.telefonos)||!Array.isArray(p.perfiles));
  if(incompleta>=0)throw fail(502,`Gestión devolvió datos incompletos (registro ${incompleta+1})`);
  return data;
}
async function obtenerPersonas(token){
  const {base,timeout}=config();
  try{
    const response=await axios.get(`${base}/api/usuarios/reporte`,{headers:{Authorization:`Bearer ${token}`,Accept:'application/json'},timeout});
    return validarDatos(response.data);
  }catch(e){
    if(e.publicMessage)throw e;
    if(e.response?.status===401)throw fail(401,'Gestión rechazó el token de la sesión');
    if(e.code==='ECONNABORTED'||e.code==='ETIMEDOUT')throw fail(504,'El servicio de gestión no está disponible');
    throw fail(502,'El servicio de gestión no está disponible');
  }
}
module.exports={obtenerPersonas,validarDatos};

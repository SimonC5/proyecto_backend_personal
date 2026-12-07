// Manejador central de errores: códigos HTTP coherentes y sin exponer detalles internos.
exports.notFound=(_q,res)=>res.status(404).json({error:'Ruta no encontrada',detalles:[]});
exports.errorHandler=(e,_q,res,_n)=>{
  if(e.type==='entity.parse.failed')return res.status(400).json({error:'El cuerpo debe ser JSON válido',detalles:['body']});
  if(e.code==='23505')return res.status(409).json({error:'Registro duplicado',detalles:e.constraint?[e.constraint]:[]});
  if(e.code==='23503')return res.status(409).json({error:'El registro está relacionado con otros datos',detalles:[]});
  if(e.code==='22P02'||e.code==='22003')return res.status(400).json({error:'Valor con formato inválido',detalles:[]});
  const status=e.status||500;
  if(status>=500)console.error(e);
  res.status(status).json({error:status>=500?'Error interno del servidor':(e.publicMessage||'Solicitud inválida'),detalles:status>=500?[]:(e.detalles||[])});
};

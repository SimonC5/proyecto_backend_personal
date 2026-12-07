// Manejador central de errores de Reportes.
exports.notFound=(_q,res)=>res.status(404).json({error:'Ruta no encontrada',detalles:[]});
exports.errorHandler=(e,_q,res,_n)=>{
  if(e.type==='entity.parse.failed')return res.status(400).json({error:'El cuerpo debe ser JSON válido',detalles:['body']});
  const status=e.status||500;
  if(status>=500)console.error(e);
  res.status(status).json({error:e.publicMessage||(status>=500?'No fue posible generar el reporte':'Solicitud inválida'),detalles:e.detalles||[]});
};

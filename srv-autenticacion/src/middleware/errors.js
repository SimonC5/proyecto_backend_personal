function notFound(_req,res) { res.status(404).json({error:'Ruta no encontrada',detalles:[]}); }
function errorHandler(err,_req,res,_next) {
  if (err.type === 'entity.parse.failed') return res.status(400).json({error:'El cuerpo debe ser JSON válido',detalles:['body']});
  if (!err.status || err.status >= 500) console.error(err);
  if (err.code === '23505') return res.status(409).json({error:'El registro ya existe',detalles:[]});
  if (err.code === '23503') return res.status(409).json({error:'El registro está relacionado con otros datos',detalles:[]});
  res.status(err.status || 500).json({error:err.publicMessage || 'Error interno del servidor',detalles:err.detalles || []});
}
module.exports = {notFound,errorHandler};

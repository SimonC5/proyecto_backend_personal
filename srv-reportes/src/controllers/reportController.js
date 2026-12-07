const {generarReporte}=require('../services/reportService');
exports.people=async(req,res,next)=>{
  try{await generarReporte(req.headers.authorization.slice(7),req.user.correo,res);}
  catch(e){if(res.headersSent){console.error(e);return res.destroy(e);}next(e);}
};

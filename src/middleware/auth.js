const jwt=require('jsonwebtoken');
module.exports=(req,res,next)=>{try{const h=req.headers.authorization||'';if(!h.startsWith('Bearer '))return res.status(401).json({error:'Sesión requerida',detalles:[]});req.user=jwt.verify(h.slice(7),process.env.JWT_SECRET,{algorithms:['HS256']});next();}catch(e){res.status(401).json({error:'Token inválido o vencido',detalles:[]});}};

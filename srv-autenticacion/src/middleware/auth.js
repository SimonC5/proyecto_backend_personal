const jwt = require('jsonwebtoken');
module.exports = function auth(req,res,next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return res.status(401).json({error:'Sesión requerida',detalles:[]});
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms:['HS256'] });
    next();
  } catch (_e) { return res.status(401).json({error:'Token inválido o vencido',detalles:[]}); }
};

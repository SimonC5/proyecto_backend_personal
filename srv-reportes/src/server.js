require('dotenv').config();const express=require('express'),cors=require('cors'),errors=require('./middleware/errors');
// CORS_ORIGIN='*' (o vacío) permite cualquier origen; si no, lista de orígenes separados por comas.
function corsOrigin(){const o=(process.env.CORS_ORIGIN||'*').split(',').map(v=>v.trim()).filter(Boolean);return !o.length||o.includes('*')?'*':o;}
const app=express();app.use(cors({origin:corsOrigin()}));app.use(express.json());
app.get('/',(_q,res)=>res.json({servicio:'reportes',estado:'activo'}));
app.use('/api/reportes',require('./routes/reportRoutes'));
app.use(errors.notFound);app.use(errors.errorHandler);
app.listen(process.env.PORT||3002,()=>console.log('Reportes activo'));

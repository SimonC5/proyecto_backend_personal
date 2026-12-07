require('dotenv').config();const express=require('express'),cors=require('cors'),auth=require('./middleware/auth'),errors=require('./middleware/errors');
// CORS_ORIGIN='*' (o vacío) permite cualquier origen; si no, lista de orígenes separados por comas.
function corsOrigin(){const o=(process.env.CORS_ORIGIN||'*').split(',').map(v=>v.trim()).filter(Boolean);return !o.length||o.includes('*')?'*':o;}
const app=express();app.use(cors({origin:corsOrigin()}));app.use(express.json({limit:'1mb'}));
app.get('/',(_q,res)=>res.json({servicio:'gestion',estado:'activo'}));app.use('/api',auth,require('./routes/apiRoutes'));app.use(errors.notFound);app.use(errors.errorHandler);
app.listen(process.env.PORT||3000,()=>console.log('Gestión activa'));

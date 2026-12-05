require('dotenv').config();const express=require('express'),cors=require('cors'),auth=require('./middleware/auth'),errors=require('./middleware/errors');
const app=express();app.use(cors({origin:process.env.CORS_ORIGIN?.split(',')||'*'}));app.use(express.json({limit:'1mb'}));
app.get('/',(_q,res)=>res.json({servicio:'gestion',estado:'activo'}));app.use('/api',auth,require('./routes/apiRoutes'));app.use(errors.notFound);app.use(errors.errorHandler);
app.listen(process.env.PORT||3000,()=>console.log('Gestión activa'));

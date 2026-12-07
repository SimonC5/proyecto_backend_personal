require('dotenv').config();const express=require('express'),cors=require('cors'),errors=require('./middleware/errors');
const app=express();app.use(cors({origin:process.env.CORS_ORIGIN?.split(',')||'*'}));app.use(express.json());
app.get('/',(_q,res)=>res.json({servicio:'reportes',estado:'activo'}));
app.use('/api/reportes',require('./routes/reportRoutes'));
app.use(errors.notFound);app.use(errors.errorHandler);
app.listen(process.env.PORT||3002,()=>console.log('Reportes activo'));

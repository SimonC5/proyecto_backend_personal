require('dotenv').config();const express=require('express'),cors=require('cors'),auth=require('./middleware/auth');
const app=express();app.use(cors({origin:process.env.CORS_ORIGIN?.split(',')||'*'}));app.use(express.json());
app.get('/',(_q,res)=>res.json({servicio:'reportes',estado:'activo'}));
app.get('/api/reportes/personas',auth,require('./controllers/reportController').people);
app.use((_q,res)=>res.status(404).json({error:'Ruta no encontrada',detalles:[]}));
app.listen(process.env.PORT||3002,()=>console.log('Reportes activo'));

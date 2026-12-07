const express = require('express');
const cors = require('cors');
// CORS_ORIGIN='*' (o vacío) permite cualquier origen; si no, lista de orígenes separados por comas.
function corsOrigin(){const o=(process.env.CORS_ORIGIN||'*').split(',').map(v=>v.trim()).filter(Boolean);return !o.length||o.includes('*')?'*':o;}
require('dotenv').config();
const { errorHandler, notFound } = require('./middleware/errors');
const app = express();
app.use(cors({ origin: corsOrigin() }));
app.use(express.json({ limit: '1mb' }));
app.get('/', (_req,res) => res.json({ servicio: 'autenticacion', estado: 'activo' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use(notFound);
app.use(errorHandler);
const port = process.env.PORT || 3001;
require('./migrations').runMigrations().finally(() => app.listen(port, () => console.log(`Autenticación activa en ${port}`)));

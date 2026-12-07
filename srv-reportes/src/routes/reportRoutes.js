const r=require('express').Router(),auth=require('../middleware/auth'),c=require('../controllers/reportController');
r.get('/personas',auth,c.people);
module.exports=r;

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import noticeRoutes from './routes/noticeRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app=express();
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));
app.use(cors({origin:process.env.CLIENT_URL||'http://localhost:5173'}));
app.use(express.json({limit:'1mb'}));
app.use('/api',rateLimit({windowMs:15*60*1000,max:300}));
app.use('/uploads',express.static(path.resolve('uploads')));
app.get('/api/health',(_req,res)=>res.json({status:'ok',service:'CampusFlow API'}));
app.use('/api/auth',authRoutes); app.use('/api/notices',noticeRoutes); app.use('/api/complaints',complaintRoutes);
app.use('/api/requests',requestRoutes); app.use('/api/admin',adminRoutes);
app.use((err,_req,res,_next)=>{
 console.error(err);
 const status=err.name==='ValidationError'||err.name==='CastError'?400:err.code===11000?409:err.message?.includes('Only JPG')?400:500;
 res.status(status).json({message:err.message||'Server error'});
});
const port=process.env.PORT||5000;
connectDB().then(()=>app.listen(port,()=>console.log(`CampusFlow API running on ${port}`))).catch(err=>{console.error(err);process.exit(1);});

import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { urlencoded } from 'body-parser';
import { connectDB } from './config/db.js';

const app=express();
const port=4000;

//MIDDLEWARE
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended:true}));


//DATABASE
connectDB();

//ROUTES

app.get('/',(req,res)=>{
    res.send("API IS WORKING");
});

app.listen(port,()=>{
    console.log(`Server Started on http://localhost:${port}`);
    
});
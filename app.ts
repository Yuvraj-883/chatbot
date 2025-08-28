import express, { Request, Response } from "express";
import deepSeekRouter from "./src/routers/deepseek.router";
import cors from 'cors';


const app = express();
app.use(cors({
    origin:'*'
}));


app.use(express.json());
app.get("/", (req:Request, res:Response)=>{
    res.send("Jai Shree Ram");
}); 

app.use("/deepseek", deepSeekRouter);

export default app;
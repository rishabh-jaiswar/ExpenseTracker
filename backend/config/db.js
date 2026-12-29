import mongoose from "mongoose";

export const connectDB=async()=>{
    await mongoose.connect("mongodb+srv://rishabhjaiswar706_db_user:7pesF2cGZwlbfppF@cluster0.jh4f2e7.mongodb.net/Expense")
    .then(()=>console.log("DB CONNECTED"));
}
// Import User model to interact with MongoDB users collection
import User from '../models/userModel'

// Used to validate email format
import validator from 'validator';

// Used to hash and compare passwords
import bcrypt from 'bcryptjs';

// Used to generate authentication tokens
import jwt from 'jsonwebtoken';

// Secret key used to generate JWT tokens
const JWT_SECRET='your_jwt_secret_here';

// Token will expire after 24 hours
const TOKEN_EXPIRE='24H';

// Function to generate JWT token using user ID
const createToken=(userId)=>
    jwt.sign({id:userId},JWT_SECRET,{expiresIn:TOKEN_EXPIRE});

// REGISTER AS USER

export async function registerUser(req,res){

    // Extract name, email and password from request body
    const{name,email,password}=req.body;

    // Check whether all fields are provided
    if(!name ||!email ||!password){
        return res.status(400).json({
            success:false,
            message:"All fields are required."
        });
    }

    // Check whether email format is valid
    if(!validator.isEmail(email)){
        return res.status(400).json({
            success:false,
            message:"Invalid Email"
        });
    }

    // Check email format again
    if(!validator.isEmail(email)){
        return res.status(400).json({
            success:false,
            message:"Invalid Email"
        });
    }

    // Check whether password contains at least 8 characters
    if(password.length<8){
        return res.status(400).json({
            success:false,
            message:"Password must have atleast 8 character."
        });
    }

    try{

        // Check whether user already exists in database
        if(await User.findOne({email})){
            return res.status(409).json({
                success:false,
                message:"User already exits."
            });
        }

        // Hash password before storing it in database
        const hashed=await bcrypt.hash(password, 10);

        // Create new user in MongoDB
        const user=await User.create({
            name,
            email,
            password: hashed
        });

        // Generate JWT token using user's ID
        const token=createToken(user._id);

        // Send successful registration response
        res.status(201).json({
            success:true,
            token,
            user:{
                id:user._id,
                name:user.name,
                email:user.email
            }
        });

    }
    catch(err)
    {
        // Display error in terminal
        console.error(err);

        // Send server error response
        res.status(500).json({
            success:false,
            message:"Server failed"
        });
    }
}


// LOGIN AS USER

export async function loginUser(req,res){

    // Extract email and password from request body
    const{email,password}=req.body;

    // Check whether both fields are provided
    if(!email ||!password){
        return res.status(400).json({
            success:false,
            message:" Both the fields are required."
        });
    }

    try{

        // Find user in MongoDB using email
        const user= await User.findOne({email});

        // Check whether email exists
        if(!email){
            res.status(401).json({
                success:false,
                message:"Invalid email or password"
            });
        }

        // Compare entered password with hashed database password
        const match= await bcrypt.compare(password, user.password);

        // Check whether password matches
        if(!match){
            res.status(401).json({
                success:false,
                message:"Invalid email or password"
            });
        }

        // Generate JWT token after successful login
        const token=createToken(user._id);

        // Send login success response
        res.json({
            success:true,
            token,
            user:{
                id:user._id,
                name:user.name,
                email:user.email
            }
        });

    }
    catch(err)
    {
        // Display error in terminal
        console.error(err);

        // Send server error response
        res.status(500).json({
            success:false,
            message:"Server failed"
        });
    }
}

// TO GET THE USER LOGIN DETAILS

export async function getCurrentUser(req,res){

    try{

        // Find logged-in user using ID stored in req.user
        // Select only name and email from database
        const user=await User.findById(req.user.id).select("name email");

        // Check whether user exists
        if(!user){
            res.status(404).json({
                success:false,
                message:"User not found."
            });
        }

        // Send logged-in user details
        res.json({
            success:true,
            user
        });

    }
    catch(err)
    {
        // Display error in terminal
        console.error(err);

        // Send server error response
        res.status(500).json({
            success:false,
            message:"Server failed"
        });
    }
}
const express=require("express");
const mongoose=require("mongoose");
const cors=require("cors");
const multer=require("multer");
const jwt=require("jsonwebtoken");
const bcrypt=require("bcryptjs");
const cloudinary=require("cloudinary").v2;

const app=express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI);

cloudinary.config({
 cloud_name:process.env.CLOUD_NAME,
 api_key:process.env.API_KEY,
 api_secret:process.env.API_SECRET
});

const User=mongoose.model("User",{username:String,password:String});
const Event=mongoose.model("Event",{image:String});

const auth=(req,res,next)=>{
 const token=req.headers.authorization;
 if(!token) return res.sendStatus(403);
 try{jwt.verify(token,"SECRET");next();}
 catch{res.sendStatus(403);}
};

app.post("/api/register",async(req,res)=>{
 const hash=await bcrypt.hash(req.body.password,10);
 await new User({username:req.body.username,password:hash}).save();
 res.send("ok");
});

app.post("/api/login",async(req,res)=>{
 const user=await User.findOne({username:req.body.username});
 if(!user) return res.sendStatus(401);

 const ok=await bcrypt.compare(req.body.password,user.password);
 if(!ok) return res.sendStatus(401);

 const token=jwt.sign({id:user._id},"SECRET");
 res.json({token});
});

const upload=multer({dest:"uploads/"});

app.post("/api/upload",auth,upload.single("image"),async(req,res)=>{
 const result=await cloudinary.uploader.upload(req.file.path);
 const event=await new Event({image:result.secure_url}).save();
 res.json(event);
});

app.get("/api/events",async(req,res)=>{
 res.json(await Event.find());
});

app.delete("/api/events/:id",auth,async(req,res)=>{
 await Event.findByIdAndDelete(req.params.id);
 res.send("deleted");
});

const PORT=process.env.PORT||3000;
app.listen(PORT);
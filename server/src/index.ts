import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import fs, { mkdir } from "fs/promises";

const app = express();
const server = createServer(app);
const io = new Server(server,{
    cors:{
        origin:"*",
        methods:[
            "GET","POST","PUT","DELETE","OPTIONS","PATCH"
        ]
    },
    maxHttpBufferSize:1e7
});

export const __dirname = dirname(fileURLToPath(import.meta.url));

app.use(express.json());
app.use(cors());
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
    next();
});

io.on("connection",socket=>{
    console.log("connection",socket.id);

    socket.on("test",()=>{
        console.log("hi");
    });
});

const port = process.env.PORT;
server.listen(port, () => {
    console.log("Listening on port:", port);
});

function checkPath(p:string|undefined,noSlashes=false){
    if(!p || p.includes("..")) return;
    if(noSlashes) if(p.includes("/")) return;
    return p;
}

app.get("/test",(req,res)=>{
    res.sendStatus(200);
});

app.get("/file/:uid/:wid/:path",(req,res)=>{
    console.log("get");
    let uid = checkPath(req.params.uid);
    let wid = checkPath(req.params.wid);
    let path = checkPath(req.params.path);
    if(!path) return res.status(400).send("Invalid path");
    if(!wid || !uid) return res.status(400).send("Missing data");

    // console.log("path",join(__dirname,"users",uid,wid,path));
    res.sendFile(join(__dirname,"users",uid,wid,path));
});

async function init(){
    let ops:Promise<any>[] = [];
    try{
        ops.push(mkdir(join(__dirname,"workspaces")));
        ops.push(mkdir(join(__dirname,"users")));
        await Promise.all(ops);
    }
    catch(e){}
}
init();
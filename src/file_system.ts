import JSZip from "@progress/jszip-esm";
import { ensurePermission, FolderManager, type RecentFolder } from "./db";
import { useGlobalStore } from "./stores/global";
import { altKey, ctrlKey, cursor, Note, removeFromList, shiftKey } from "./util";
import { setFileSaved, useFileStore, type GenericOpenableFile } from "./stores/files";
import type { Result, WorkspaceMeta, WorkspacePermissions } from "./types/core_types";
import { httpReq, openRemoteWorkspace, server_url, sockEmit, socket, useNetworkStore } from "./stores/network";
import { shallowReactive, shallowRef } from "vue";
import type { OpenedFile } from "./files/opened_files";

// let db:IDBDatabase|undefined = undefined;

// const dbOpenReq = indexedDB.open("umm",0);
// dbOpenReq.onerror = (e)=>{
//     console.error("error loading db",e);
// };
// dbOpenReq.onsuccess = (e)=>{
//     console.log(":: opened db successfully");
//     db = dbOpenReq.result;
// };
// dbOpenReq.onupgradeneeded = (e)=>{
//     db = (e.target as any).result;
//     if(!db) return;

//     db.onerror = e=>{
//         console.error("error loading db",e);
//     };

//     let workspaceStore = db.createObjectStore("recent_workspaces",{keyPath:"openDate"});

//     workspaceStore.createIndex("openDate","openDate",{unique:true});
    
// };


export abstract class Workspace{
    constructor(){
        this.id = Workspace._i++;
        Workspace.list.push(this);
    }
    id = -1;
    static _i = 0;
    static list:Workspace[] = [];

    abstract isSameFolder(f:RecentFolder):boolean;

    abstract isRemote():boolean;

    // 

    static autoLoadFirstFile = true;
    
    // 

    abstract createFileURL(path:string):Promise<string>;
    abstract revokeFileURL(path:string):Promise<void>;

    async open(){
        if(!await this.openConnection()){
            console.warn(":: failed to open fs connection");
            return false;
        }

        console.log(":: opened fs: "+this.getName());
        return true;
    }
    async close(){
        let name = this.getName();
        
        if(!await this.closeConnection()){
            console.warn(":: failed to close fs connection");
            return false;
        }

        console.log(":: closed fs: "+name);
        return true;
    }
    async free(){
        removeFromList(Workspace.list,this);
    }

    abstract isConnected():boolean;
    abstract getName():string;

    /**
     * Open the workspace to read/write access.
     * 
     * Returns true/false if it was successful or not
     */
    abstract openConnection():Promise<boolean>;
    abstract closeConnection():Promise<boolean>;

    abstract openFile(path:string,readOnly?:boolean):Promise<FileContents|undefined>;
    abstract readdir(path:string):Promise<DirObj[]>;
    
    abstract writeFile(path:string,data:Uint8Array<ArrayBuffer>|string):Promise<WriteFileRes|undefined>;
    abstract writeFolder(path:string):Promise<boolean>;
    abstract pathExists(path:string):Promise<boolean>;
    abstract deleteItem(path:string):Promise<boolean>;

    // 
    abstract onFileSaveChange(path:string,v:boolean):Promise<boolean>;
    abstract onFileOpen(path:string,saved?:boolean):Promise<boolean>;
    abstract onFileClose(path:string):Promise<boolean>;
    abstract onFileView(path:string):Promise<boolean>;
}

export type FileContents = {
    name:string;
    type:FItemKind;
    data:ArrayBuffer;
    // mime:string;
};

export type WriteFileRes = {
    time:number;
};

export type FItemKind = "folder"|"file"|"link";

export type DirObj = {
    name:string;
    type:FItemKind;
    // mime:string;
};

export class FItem{
    constructor(name:string){
        this.name = name;
    }
    name:string;
};

export class FFolder extends FItem{
    items:(FFolder | FFile)[] = [];
}

export class FFile extends FItem{
    
}

export function resolvePath(path:string){
    path = normalizePath(path);
    if(path == "") return ["",""];
    let split = path.split("/");
    let name = split.pop() ?? "";
    return [split.join("/"),name];
}

export function resolveFileName(name:string,includeDot=false){
    name = name.trim();

    if(name == "") return ["",""];
    if(!name.includes(".")) return [name,""];

    let ind = name.lastIndexOf(".");

    return [name.substring(0,ind),name.substring(ind+(includeDot?0:1))];
}

export function normalizePath(path:string){
    // if(path.startsWith("/")) path = path.substring(1,path.length);
    // else if(path.endsWith("/")) path = path.substring(0,path.length-1);
    // return path;
    return path.replace(/(^\/+)|(\/+$)/g,"").replace(/\/\/+/g,'/'); // remove all leading and trailing /'s, also all ////+ combine into /
}

export function splitPath(path:string){
    let p = normalizePath(path);
    if(p == "") return [];
    return p.split("/");
}

export function joinPath(...items:string[]){
    return normalizePath(items.join("/"));
}

// 

export class LocalWorkspace extends Workspace{
    constructor(){
        super();
    }

    recentFolder?:RecentFolder;

    isSameFolder(f: RecentFolder): boolean {
        return f.handle.name == this.handle?.name && f.id == this.handle.name; // <-- for now
    }

    isRemote(): boolean {
        return false;
    }

    fileURLMap = new Map<string,string>();
    
    async createFileURL(path: string): Promise<string> {
        let existing = this.fileURLMap.get(path);
        if(existing) return existing;
        
        await this.revokeFileURL(path); // <-- just in case

        let file = await this.openFile(path);
        // return "";
        if(!file){
            console.warn("couldn't find file for this path");
            return "#";
        }

        // let blob = new Blob([file.data],{type:"image/png"});
        let blob = new Blob([file.data],{type:"image/any"});
        let url = URL.createObjectURL(blob);
        
        this.fileURLMap.set(path,url);
        console.log("::::: OPENED url",url);
        return url;
    }
    async revokeFileURL(path: string): Promise<void> {
        let url = this.fileURLMap.get(path);
        if(!url) return;
        console.log("::::: REVOKED url",url);
        this.fileURLMap.delete(path); // actually remove it from the cache
        URL.revokeObjectURL(url);
    }
    
    static async openPrompt(){
        let w = new LocalWorkspace(); // open a new local workspace...
        if(await w.open()){
            useGlobalStore().ws = w;
            return w;
        }
    }
    static async openFromHandle(handle:FileSystemDirectoryHandle,dontOpenYet=false){
        let res = await ensurePermission(handle);
        if(!res){
            console.warn("permission was not granted to open the folder");
            return;
        }
        
        let w = new LocalWorkspace(); // open a new local workspace...
        w.handle = handle;
        console.log("...open from handle...");
        (window as any).h = handle;

        if(dontOpenYet) return w;
        if(await w.open()){
            useGlobalStore().ws = w;
            return w;
        }
    }

    handle?:FileSystemDirectoryHandle;

    isConnected(): boolean {
        return this.handle != undefined;
    }

    getName(): string {
        return (this.handle?.name ?? "(Not loaded)") || "(No name)";
    }

    async openConnection(): Promise<boolean> {
        if(!this.handle) this.handle = await FolderManager.openFolder();
        // else{
        if(this.handle){
            let f = await FolderManager.saveFolder(this.handle); // <-- for when you open a folder it needs to resave with the new open date; hopefully this is okay bc it runs every time on refresh when it auto loads the workspace!
            this.recentFolder = f;
        }

        localStorage.removeItem("mostRecentRemoteWS");
        
        return this.handle != undefined;
    }

    async closeConnection(): Promise<boolean> {
        if(!this.handle) return false;
        this.handle = undefined;
        return true;
    }

    // 

    async getPathHandle(path:string,create?:boolean){
        if(!this.handle) return;
        let spot = this.handle;

        let split = splitPath(path);
        for(const name of split){
            // console.log("get dir handle...",`[${name}]`,name.length,path,path.length,split);
            try{
                spot = await spot.getDirectoryHandle(name,{create});
            }
            catch(e){
                // console.warn("couldn't get dir",name,e);
                return;
            }
        }

        return spot;
    }
    useVerbose = false;
    async getFileHandle(path:string,create?:boolean,createPath?:boolean){
        if(!this.handle) return;
        let spot = this.handle;

        let [p,fname] = resolvePath(path);
        if(this.useVerbose) console.log("...get file handle...",p,fname);

        let split = splitPath(p);
        for(let i = 0; i < split.length; i++){
            let name = split[i];
            if(this.useVerbose) console.log("get FILE dir handle...",name);
            try{
                spot = await spot.getDirectoryHandle(name,{create:createPath});
            }
            catch(e){
                console.warn("couldn't get dir",name,e);
                return;
            }
        }

        // console.warn("...testing",`[${fname}]`,spot);
        if(this.useVerbose){
            // console.warn("using this name....",fname,fname == "image_2026_1_21_487.png");
            // fname = "image_2026_1_21_487.png";
        }
        return await spot.getFileHandle(fname,{create});
    }

    async readdir(path: string): Promise<DirObj[]> {
        if(!this.handle) return [];
        let h = await this.getPathHandle(path);
        if(!h) return [];

        let ar:DirObj[] = [];

        let map:Record<string,FItemKind> = {
            "file":"file",
            "directory":"folder"
        };

        for await(const [name,v] of h.entries()){
            ar.push({
                name,
                type:map[v.kind]
            });
        }
        
        return ar;
    }

    async openFile(path: string): Promise<FileContents|undefined> {
        if(!this.handle) return;
        let h = await this.getFileHandle(path);
        if(!h) return;

        let f = await h.getFile();
        if(!f) return;
        
        return {
            name:f.name,
            type:"file",
            data:await f.arrayBuffer(),
            // mime:f.type
        };
    }

    async writeFile(path: string, data:Uint8Array<ArrayBuffer>|string): Promise<WriteFileRes | undefined> {
        if(!this.handle) return;
        let start = performance.now();

        let h = await this.getFileHandle(path,true,true);
        if(!h){
            console.warn("writeFile:",path,"couldn't get handle");
            return;
        }

        let f = await h.getFile();
        if(!f){
            console.warn("writeFile:",h,"couldn't get file");
            return;
        }

        let w = await h.createWritable();
        // let te = new TextEncoder();
        // let w2 = w.getWriter();
        // let bytes = (typeof data == "string" ? te.encode(data) : data);
        
        try{
            await w.write(data);
            await w.close();

            return {
                time:performance.now()-start
            };
        }
        catch(e){
            console.warn("writeFile: failed",e);
            await w.close();
            
            return;
        }
    }

    async writeFolder(path: string): Promise<boolean> {
        if(!this.handle) return false;
        try{
            let h = await this.getPathHandle(path,true);
            return h != undefined;
        }
        catch(e){
            console.warn("error writing folder",e);
            return false;
        }
    }
    async pathExists(path: string): Promise<boolean> {
        if(!this.handle) return false;
        try{
            let h = await this.getPathHandle(path,false);
            return h != undefined;
        }
        catch(e){
            console.warn("error checking if path exists",e);
            return false;
        }
    }
    async deleteItem(path: string): Promise<boolean> {
        if(!this.handle) return false;
        try{
            let [parentPath,p] = resolvePath(path);
            let h = await this.getPathHandle(parentPath,false);
            if(!h) return false;

            try{
                await h.removeEntry(p,{recursive:true});
                return true;
            }
            catch(e){
                console.warn("error deleting folder [1]",e);
                return false;
            }
        }
        catch(e){
            console.warn("error deleting folder [2]",e);
            return false;
        }
    }

    // 

    async onFileSaveChange(path: string, v: boolean): Promise<boolean> {
        return true;
    }
    async onFileOpen(path: string): Promise<boolean> {
        return true;
    }
    async onFileClose(path: string): Promise<boolean> {
        return true;
    }
    async onFileView(path: string): Promise<boolean> {
        return true;
    }
}

export function getDefaultPermissions():WorkspacePermissions{
    return {
        edit:false,
        view:false
    };
}

export class RemoteWorkspace extends Workspace{
    async createFileURL(path: string): Promise<string> {
        if(!this.meta || !socket) return "#";
        let url = new URL(`${server_url.value}/file/${this.meta.owner}/${this.meta.wid}`);
        url.searchParams.set("path",path);
        url.searchParams.set("sid",socket.id ?? "");
        return url.href;
    }
    async revokeFileURL(path: string): Promise<void> {}

    // fileURLMap = new Map<string,string>();
    
    // async createFileURL(path: string): Promise<string> {
    //     let existing = this.fileURLMap.get(path);
    //     if(existing) return existing;
        
    //     await this.revokeFileURL(path); // <-- just in case

    //     let file = await this.openFile(path);
    //     // return "";
    //     if(!file){
    //         console.warn("couldn't find file for this path");
    //         return "#";
    //     }

    //     // let blob = new Blob([file.data],{type:"image/png"});
    //     let blob = new Blob([file.data],{type:"image/any"});
    //     let url = URL.createObjectURL(blob);
        
    //     this.fileURLMap.set(path,url);
    //     console.log("::::: OPENED url",url);
    //     return url;
    // }
    // async revokeFileURL(path: string): Promise<void> {
    //     let url = this.fileURLMap.get(path);
    //     if(!url) return;
    //     console.log("::::: REVOKED url",url);
    //     this.fileURLMap.delete(path); // actually remove it from the cache
    //     URL.revokeObjectURL(url);
    // }

    // 

    meta?:WorkspaceMeta;
    perm = getDefaultPermissions();

    isRemote(): boolean {
        return true;
    }

    // 

    static async openByPartialMeta(owner:string,wid:string,ops:{dontOpenYet?:boolean}){
        return this.openByMeta({owner,wid} as WorkspaceMeta,ops);
    }
    static async openByMeta(meta:WorkspaceMeta,ops:{
        dontOpenYet?:boolean
    }={}){
        let w = new RemoteWorkspace();
        w.meta = meta;
        
        if(ops.dontOpenYet) return w;
        if(await w.open()){
            useGlobalStore().ws = w;
            return w;
        }
    }

    isConnected(): boolean {
        return false;
    }

    getName(): string {
        return (this.meta?.name ?? "(Not loaded)") || "(No name)";
    }

    isSameFolder(f: RecentFolder): boolean {
        return false; // <-- can't be the same as a local folder
    }

    async openConnection(): Promise<boolean> {
        if(!this.meta) return false; // <-- at least at this time meta data is required first, maybe i could add a check here to fetch it from the server if needed but it's okay for now
        const res = await openRemoteWorkspace(this.meta.owner,this.meta.wid);
        if(!res || !res.ok || !res.data) return false;

        this.meta = res.data.workspace; // <-- update the meta data just in case
        this.perm = res.data.perm;

        localStorage.setItem("mostRecentRemoteWS",JSON.stringify(this.meta));

        sockEmit("openWorkspace",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid
            }
        });

        return true;
    }
    async closeConnection(): Promise<boolean> {
        // do we need to tell the server we're closing it? -- maybe to clear it from cache

        this.meta = undefined;
        this.perm = getDefaultPermissions();
        
        return true;
    }

    // 

    async readdir(path: string): Promise<DirObj[]> {
        if(!socket) return [];
        if(!this.meta) return [];
        
        const res = await httpReq<{
            items:{
                name:string;
                type:FItemKind;
            }[];
        }>("GET","workspace/:uid/:wid/readdir",{
            auth:true,
            params:{
                uid:this.meta.owner,
                wid:this.meta.wid,
            },
            query:{
                path
            },
            retType:"json"
        });
        if(!res || !res.ok || !res.data){
            alert("Failed to readdir: "+res?.text)
            return [];
        }

        return res.data.items;
    }

    async openFile(path: string): Promise<FileContents | undefined> {
        if(!socket) return;
        if(!this.meta) return;

        const res = await sockEmit<Uint8Array>("getFile",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid,
                path
            }
        });

        if(res.ok && res.data) return {
            data:new Uint8Array(res.data).buffer,
            name:resolvePath(path)[1],
            type:"file"
        };
        
        // const res = await new Promise<FileContents|undefined>(resolve=>{
        //     socket!.emit("getFile",this.meta!.owner,this.meta!.wid,path,(res:Result<Uint8Array>)=>{
        //         const [err,data] = res;
        //         if(err){
        //             resolve(undefined);
        //             alert("Failed to open file at path: "+path+"\n\n"+err.code+": "+err.msg);
        //         }
        //         else{
        //             resolve({
        //                 data:new Uint8Array(data).buffer, // <-- TODO: what is going on here?
        //                 name:resolvePath(path)[1],
        //                 type:"file"
        //             });
        //         }
        //     });
        // });
        // return res;
    }

    async writeFile(path: string, data: Uint8Array<ArrayBuffer> | string): Promise<WriteFileRes | undefined> {
        if(!socket) return;
        if(!this.meta) return;
        let start = performance.now();

        const res = await sockEmit<boolean>("writeFile",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid,
                path,
                data
            }
        });

        if(!res.ok || !res.data) return;

        return {
            time:performance.now()-start
        };

        // const res = await new Promise<FileContents|undefined>(resolve=>{
        //     socket!.emit("writeFile",this.meta!.owner,this.meta!.wid,path,data,(res:Result)=>{
        //         const [err,d] = res;
        //         if(err){
        //             resolve(undefined);
        //             alert("Failed to write file at path: "+path+"\n\n"+err.code+": "+err.msg);
        //         }
        //         else{
        //             resolve({
        //                 data:new Uint8Array(d).buffer, // <-- TODO: what is going on here?
        //                 name:resolvePath(path)[1],
        //                 type:"file"
        //             });
        //         }
        //     });
        // });
        // if(!res) return;
    }
    async writeFolder(path: string): Promise<boolean> {
        if(!socket) return false;
        if(!this.meta) return false;

        const res = await sockEmit<boolean>("writeFolder",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid,
                path
            }
        });

        if(!res.ok || !res.data) return false;
        return true;
    }

    async pathExists(path: string): Promise<boolean> {
        if(!socket) return false;
        if(!this.meta) return false;

        const res = await sockEmit<boolean>("pathExists",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid,
                path
            }
        });

        if(!res.ok || !res.data) return false;
        return true;
    }

    async deleteItem(path: string): Promise<boolean> {
        if(!socket) return false;
        if(!this.meta) return false;

        // const [_path,filename] = resolvePath(path);
        // const [name,ext] = resolveFileName(filename);

        const res = await sockEmit<boolean>("deleteFile",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid,
                path,
                // type:ext != "" ? "file" : "folder"
            }
        });

        if(!res.ok || !res.data) return false;
        return true;
    }

    // 

    async onFileSaveChange(path: string, v: boolean): Promise<boolean> {
        if(!this.meta) return false;
        
        const res = await sockEmit("file:saveChange",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid,
                path,
                saved:v
            }
        });

        return res.ok;
    }
    async onFileOpen(path: string, saved?:boolean): Promise<boolean> {
        if(!this.meta) return false;
        
        const res = await sockEmit("file:open",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid,
                path,
                saved
            }
        });

        return res.ok;
    }
    async onFileClose(path: string): Promise<boolean> {
        if(!this.meta) return false;
        
        const res = await sockEmit("file:close",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid,
                path
            }
        });

        return res.ok;
    }
    async onFileView(path: string): Promise<boolean> {
        if(!this.meta) return false;
        
        const res = await sockEmit("file:view",{
            body:{
                owner:this.meta.owner,
                wid:this.meta.wid,
                path
            }
        });

        return res.ok;
    }
}

export class InMemoryWorkspace extends Workspace{
    constructor(){
        super();
    }

    isSameFolder(f: RecentFolder): boolean {
        return false;
    }

    isRemote(): boolean {
        return false;
    }

    // 

    fileURLMap = new Map<string,string>();

    async createFileURL(path: string): Promise<string> {
        let existing = this.fileURLMap.get(path);
        if(existing) return existing;
        
        await this.revokeFileURL(path); // <-- just in case

        let file = await this.openFile(path);
        if(!file){
            console.warn("couldn't find file for this path");
            return "#";
        }

        let blob = new Blob([file.data],{type:"image/any"});
        let url = URL.createObjectURL(blob);
        
        this.fileURLMap.set(path,url);
        // console.log("::::: OPENED url",url);
        return url;
    }
    async revokeFileURL(path: string): Promise<void> {
        let url = this.fileURLMap.get(path);
        if(!url) return;
        // console.log("::::: REVOKED url",url);
        this.fileURLMap.delete(path); // actually remove it from the cache
        URL.revokeObjectURL(url);
    }

    // 

    static async open(){
        let w = new InMemoryWorkspace();
        if(await w.open()){
            // useGlobalStore().ws = w;
            return w;
        }
    }

    // 

    isConnected(): boolean {
        return true; // always loaded, it's in ram stored within this class
    }

    getName(): string {
        return "(In-Memory Workspace: "+this.id+")";
    }

    async openConnection(): Promise<boolean> {
        return true;
    }

    async closeConnection(): Promise<boolean> {
        // should we clear everything on here? probably but...
        return true;
    }

    // 

    root:InMemoryFolder = {
        name:"root",
        items:{}
    };

    private getDirOrCreate(path:string,create=false){
        const items = splitPath(path);
        let f = this.root;
        for(const item of items){
            if(f.items[item]) f = f.items[item] as InMemoryFolder;
            else if(create){
                let f2 = {
                    name:item,
                    items:{}
                };
                f.items[item] = f2;
                f = f2;
            }
            else break;
        }
        return f;
    }

    private getFileOrCreate(path:string,data?:ArrayBuffer){
        const [path2,filename] = resolvePath(path);
        
        const f = this.getDirOrCreate(path2,data != undefined);

        if(data == undefined || f.items[filename]) return f.items[filename] as InMemoryFile|undefined;
        
        const f2:InMemoryFile = {
            name:filename,
            data
        };
        f.items[filename] = f2;
        return f2;
    }

    // 

    async openFile(path: string, readOnly?: boolean): Promise<FileContents | undefined> {
        const f = this.getFileOrCreate(path);
        if(!f) return;
        return {
            name:f.name,
            type:"file",
            data:f.data
        };
    }

    async writeFile(path: string, data: Uint8Array<ArrayBuffer> | string): Promise<WriteFileRes | undefined> {
        let start = performance.now();

        let buf:ArrayBuffer;
        if(typeof data == "string") buf = new TextEncoder().encode(data).buffer;
        else buf = data.buffer;
        
        const f = this.getFileOrCreate(path,buf);
        if(!f) return;

        f.data = buf;

        return {
            time:performance.now()-start
        };
    }

    async readdir(path: string): Promise<DirObj[]> {
        const f = this.getDirOrCreate(path);
        if(!f) return [];
        let items:DirObj[] = [];

        for(const key in f.items){
            const item = f.items[key];
            items.push({
                name:item.name,
                type:("items" in item) ? "folder" : "file"
            });
        }

        return items;
    }

    async pathExists(path: string): Promise<boolean> {
        return this.getFileOrCreate(path) != undefined;
    }

    async writeFolder(path: string): Promise<boolean> {
        const f = this.getDirOrCreate(path,true);
        return f != undefined;
    }

    async deleteItem(path: string): Promise<boolean> {
        const [path2,name] = resolvePath(path);

        const f = this.getDirOrCreate(path2);
        if(!f) return false;

        if(!f.items[name]) return false;

        delete f.items[name];
        return true;
    }

    // 

    async onFileSaveChange(path: string, v: boolean): Promise<boolean> {
        return true;
    }
    async onFileOpen(path: string, saved?: boolean): Promise<boolean> {
        return true;
    }
    async onFileClose(path: string): Promise<boolean> {
        return true;
    }
    async onFileView(path: string): Promise<boolean> {
        return true;
    }
}

type InMemoryFolder = {
    name:string;
    items:Record<string,InMemoryFolder|InMemoryFile>;
};
type InMemoryFile = {
    name:string;
    data:ArrayBuffer;
};

document.addEventListener("keydown",async e=>{
    let k = e.key;
    if(k == "d" && ctrlKey && !altKey && !shiftKey){
        e.preventDefault();

        let w = new LocalWorkspace();
        if(await w.open()){
            useGlobalStore().ws = w;
        }
    }
    if(k == "s" && ctrlKey && !altKey && !shiftKey){
        e.preventDefault();
        // if(!useGlobalStore().ws){
        //     alert("Can't save a file unless a workspace is opened");
        //     return;
        // }

        await saveFile(undefined);
    }
});

/**
 * If file is undefined then it'll be set to fs.activeFile, and if still undefined then it will exit
 */
export async function saveFile(file:GenericOpenableFile|undefined){
    const fs = useFileStore();
    const ns = useNetworkStore();

    if(!file) file = fs.activeFile;
    if(!file){
        console.warn("no opened file to save");
        return;
    }

    // let n = cursor.note;
    if(!file.data){
        console.warn("no note to save");
        return;
    }

    if(file.ws.isRemote() && !ns.online){
        alert("Can't save while offline");
        return;
    }

    if(file.data instanceof Note){
        let w = file.ws ?? file.data.ws ?? useGlobalStore().ws;
        if(!w){
            console.warn("can't save file, no workspace loaded");
            alert("Can't save a file unless a workspace is opened");
            return;
        }
        let ogPath = file.path;

        // let fileName = n.getFileName();
        let fileName = file.name;
        let needsRename = (file.path.startsWith("#") || !fileName || !file.path || !file.path.includes(fileName));
        // let needsRename = (n.path.startsWith("#") || !fileName || !n.path || !n.path.includes(fileName));

        // let format = "single" as "single"|"package";
        let format = "package" as "single"|"package";

        if(needsRename){
            let newName = prompt("Enter file name:\n(No file extension)")?.trim();
            if(!newName) return;
            fileName = newName;

            file.path = joinPath(fs.explorerPath,newName);
            // name = newName + ".umm";
        }
        if(!fileName.endsWith(".umm")) fileName += ".umm";

        // if(cursor.note) cursor.note.path = fileName;
        // n.path = fileName;
        if(file){ // <-- update the file
            file.name = fileName;
            let [path,name] = resolvePath(file.path);
            file.path = joinPath(path,fileName).replace("#","");
        }
        // else{ // <-- create the file ref?
        //     // let item = fs.openedFiles.find(v=>v.)
        //     n.file = reactive({
        //         name:fileName,
        //         path:joinPath(fs.explorerPath,fileName),
        //         saved:true,
        //         ws:w,
        //         data:n,
        //         contents:{
        //             data:new ArrayBuffer(0),
        //             name:fileName,
        //             type:"file" as const
        //         }
        //     });
        // }

        let data = await file.data.serializeNote();
        if(!data){
            console.warn("saveFile: failed to serialize note");
            return;
        }
        let str = JSON.stringify(data);
        let dataBuffer:string|Uint8Array<any> = str;

        if(format == "package"){
            const zip = new JSZip();

            // const [name,ext] = resolveFileName(fileName);
            zip.file("data.json",str);

            let buffer = await zip.generateAsync({type:"uint8array",compression:"STORE"});
            dataBuffer = buffer;

            console.log(":: generated zip file");

            file.contents.data = buffer.buffer as ArrayBuffer;
        }

        // let res = await w.writeFile("demo.json",str);
        // let res = await w.writeFile(fileName,new Uint8Array(buffer));
        let res = await w.writeFile(file.path,dataBuffer);
        // let res = await w.writeFile("demo.umm",dataBuffer);

        console.log("saveFile: result",res);
        if(res != undefined){
            // n.saved = true; // save was successful
            setFileSaved(file,true);
            console.log("success!",res.time);
            cursor.updateExplorerFiles();
        }

        if(ogPath != file.path){
            file.ws.onFileClose(ogPath); // <-- let the server know
            file.ws.onFileOpen(file.path);
        }
    }
    else{
        console.warn("Unsupported file type to save: "+file.name);
        alert("Unsupported file type to save: "+file.name);
    }
}


// 

export const scratchPadWorkspaces = shallowReactive<InMemoryWorkspace[]>([]);
export const openedScratchPadFiles = shallowReactive<OpenedFile<Note>[]>([]);
export const activeScratchPadFile = shallowRef<OpenedFile<Note>>();
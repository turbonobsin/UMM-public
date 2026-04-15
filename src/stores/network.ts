// localStorage.removeItem("__umm__server_url","http://vcs-budgie:3000")

import type { Result, Ret_M_AddChange, Ret_M_SetBlockState, UserMeta, WorkspaceMeta, WorkspacePermissions } from "@/types/core_types";
import { defineStore } from "pinia";
import { io, Socket } from "socket.io-client";
import { computed, reactive, ref, type Ref } from "vue";
import { useGlobalStore } from "./global";
import type { Menu } from "@/components/composables/menu";
import { RemoteWorkspace, saveFile, Workspace } from "@/file_system";
import { useFileStore } from "./files";
import { cursor, Note, wait } from "@/util";
import { Hist } from "@/history";

let _loginPromRes = ()=>{};
export let loginProm:Promise<void> = new Promise<void>(resolve=>_loginPromRes = resolve);

export type LoadingCategory = "network";

export type HttpReqOptions = {
    params?:Record<string,string|undefined>;
    query?:Record<string,any>;
    headers?:Record<string,string>;
    /**
     * If this is not set and body is defined then defaults to "application/json"
     */
    contentType?:string;
    body?:any;
    token?:string;
    autoToken?:boolean;
    auth?:boolean;
    isFormData?:boolean;
    retType?:"text"|"json"|"blob";

    /**Category for loading */
    cat?:LoadingCategory;
};

export const loadingCategories = reactive<Record<LoadingCategory,{
    loading:boolean
}>>({
    "network":{
        loading:false
    }
});


export async function httpReq<T>(method:string,endpoint:string,ops:HttpReqOptions){
    const ns = useNetworkStore();
    // if(!ns.online || !socket?.connected){
    if(!navigator.onLine){
        return {
            data:undefined,
            ok:false,
            status:400,
            text:"You are offline"
        };
    }
    
    if(!socket) return;

    if(ops.cat) loadingCategories[ops.cat].loading = true;
    
    let originalEndpoint = endpoint;
    if(ops.params){
        let keys = Object.keys(ops.params);
        for(const key of keys){
            endpoint = endpoint.replace(":"+key,ops.params[key] ?? "");
        }
    }
    
    let url = new URL(server_url.value+"/"+endpoint);
    let headers:Record<string,string> = {};
    let fetchOptions:RequestInit = {
        method,
        headers
    };

    // if(ops.autoToken) ops.token = getToken();
    // if(ops.token){
        // headers["Authorization"] = `Bearer ${ops.token}`; // the user's token
    // }
    if(ops.auth && socket.id) headers["X-Session-ID"] = socket.id; // the user's token
    
    // query params
    if(ops.query){
        let keys = Object.keys(ops.query);
        for(const key of keys){
            url.searchParams.set(key,ops.query[key]);
        }
    }

    // body
    if(ops.body){
        // json body
        if(ops.contentType == undefined){
            fetchOptions.body = JSON.stringify(ops.body);
            headers["Content-Type"] = "application/json";
        }
        else{
            fetchOptions.body = ops.body as any;
            // if(ops.contentType != "") headers["Content-Type"] = ops.contentType;
        }
    }
    // const loadingStore = useLoadingStore();
    
    let res:Response;
    let request = fetch(url,fetchOptions);
    // loadingStore.startRequest(request);
    let resData:T|undefined;
    let resText:string|undefined;

    // the try/catch is needed for laptop going to sleep/back on when it loses internet
    try{
        res = await request;
        // await wait(10000); // loading DEBUG
    }
    catch(e){
        res = {
            status:500,
            statusText:"Unknown error",
            async text(){
                return "Unknown error";
            }
        } as Response;
    }

    if(res.ok){
        let retType = ops.retType ?? "text";
        try{
            if(retType == "json") resData = await res.json();
            else if(retType == "text"){
                resText = await res.text();
                resData = resText as any;
            }
            else if(retType == "blob") resData = await res.blob() as any;
        }
        catch(e){
            
        }
    }
    else{
        resText = await res.text();
    }

    // loadingStore.endRequest(request);

    // errorRegistry.fire(method,originalEndpoint,res,resData);

    if(ops.cat) loadingCategories[ops.cat].loading = false;
    
    return {
        res,
        data:resData,
        text:resText,
        status:res.status,
        ok:res.ok
    };
}

export type SockEmitOptions = {
    args?:any[];
    body?:Record<string,any>;
};

export async function sockEmit<T>(id:string,ops:SockEmitOptions){
    const ns = useNetworkStore();
    
    if(!ns.online || !socket?.connected){
        return {
            data:undefined,
            ok:false,
            status:400,
            text:"You are offline"
        };
    }
    
    const res = await new Promise<Result<T>|undefined>(resolve=>{
        socket!.emit(id,ops.body,...(ops.args ?? []),(res:Result<T>)=>{
            resolve(res);
        });
    });
    if(!res) return {
        data:undefined,
        ok:false,
        text:"Unknown error"
    };

    const [err,data] = res;

    return {
        data,
        ok:res != undefined,
        status:err ? err.code : 200,
        text:err ? err.msg : ""
    };
}

export function getToken(){
    return localStorage.getItem("umm_token") ?? undefined;
}
export function getUsername(){
    return localStorage.getItem("umm_username") ?? undefined;
}

// workspaces
export async function createRemoteWorkspace(data:Partial<WorkspaceMeta>){
    const res = await httpReq<{
        workspace:WorkspaceMeta;
    }>("POST","workspace/create",{
        auth:true,
        body:{
            // name,icon
            ...data
        },
        retType:"json"
    });
    if(!res) return;
    if(!res.ok || !res.data){
        alert("Error creating Remote Workspace: "+res.text);
        return;
    }

    let w = res.data.workspace;
    setTimeout(()=>{
        // openRemoteWorkspace(w.owner,w.wid);
        RemoteWorkspace.openByMeta(w);
    },0);

    return res;
}
export async function getRemoteWorkspaces(){    
    const res = await httpReq<{
        workspaces:WorkspaceMeta[];
    }>("GET",`workspace/list`,{
        auth:true,
        retType:"json"
    });
    if(!res) return;
    if(!res.ok || !res.data){
        alert("Error getting Remote Workspaces: "+res.text);
        return;
    }

    return res;
}
export async function openRemoteWorkspace(username:string,wid:string){
    const res = await httpReq<{
        workspace:WorkspaceMeta;
        perm:WorkspacePermissions;
    }>("GET",`workspace/${username}/${wid}`,{
        auth:true,
        retType:"json"
    });
    if(!res) return;
    if(!res.ok || !res.data){
        alert("Error retrieving Remote Workspace: "+res.text);
        return;
    }

    return res;
}

export let socket:Socket|undefined = undefined;

export const server_url = ref(localStorage.getItem("__umm__server_url") ?? `http://localhost:3000`);
(window as any).getServerUrl = ()=>{
    return server_url.value;
};

export const useNetworkStore = defineStore("network",()=>{

    const online = ref(false);
    const token = ref<string>();
    const user = ref<UserMeta>();
    const loggedIn = computed(()=>{
        return token.value != undefined;
    });
    const connected = computed(()=>{
        if(connecting.value) return false;
        return online.value && loggedIn.value;
    });
    // const connecting = ref(false);
    const connecting = computed(()=>{
        return loadingCategories.network.loading;
    });

    // settings/options
    const emitRealtimeEvents = computed(()=>{
        // return false; // <-- for now since it sends so many messages to the server constantly
        let ws = useGlobalStore().ws;
        if(!ws) return false;

        if(!ws.isRemote()) return false;

        if(ws instanceof RemoteWorkspace){
            if(!ws.meta) return false;

            if(ws.meta.perm.public?.edit) return true; // <-- just for now this is the only case
        }
        
        return false;
    });
    // 

    function connectSocket(){
        console.log("connect socket");
        
        socket = io(server_url.value,{
            auth:{
                token:getToken()
            },
            autoConnect:true,
            reconnection:true,
        });

        socket.on("connect",async ()=>{
            console.log("connected",socket?.id);
            _loginPromRes();
            online.value = true;
            token.value = getToken();
            
            let userMeta = await httpReq<{user:UserMeta}>("GET","me",{
                auth:true,
                cat:"network",
            });
            
            console.log("USER META",userMeta?.status,userMeta?.data);
            if(userMeta?.data){
                // successfully loaded user
                user.value = userMeta.data.user;
            }
        });
        socket.on("disconnect",()=>{
            console.log("disconnected");
            online.value = false;
        });

        // 

        socket.on("server:prepare-restart",async (cb:()=>void)=>{
            const fs = useFileStore();
            let proms:Promise<void>[] = [];
            for(const f of fs.openedFiles){
                proms.push(saveFile(f));
            }
            await Promise.all(proms);
            await wait(100); // <-- just in case?
            
            cb();
        });

        // Multiplayer

        socket.on("m_setBlockState",async (data:Ret_M_SetBlockState)=>{
            console.log("m_setBlockState",data);
            
            if(!data) return;
            if(!data.states2.length) return; // <-- just in case

            const fs = useFileStore();

            const workspaces = [...new Set(fs.openedFiles.map(v=>v.ws instanceof RemoteWorkspace && v.ws.meta ? v.ws : undefined).filter(v=>!!v))];
            const w = workspaces.find(v=>v.meta!.owner == data.owner && v.meta!.wid == data.wid);
            if(!w){
                console.warn("couldn't find workspace for multiplayer update",data.owner,data.wid);
                return;
            }
            const f = fs.openedFiles.find(v=>v.ws.id == w.id && v.path == data.path);
            if(!f){
                console.warn("couldn't find file for multiplayer update",data.owner,data.wid,data.path);
                return;
            }

            const note = f.data;
            if(!(note instanceof Note)){
                console.warn("file wasn't a NOTE for multiplayer update",data.owner,data.wid,data.path,note);
                return;
            }

            // if(cursor.note?.noteId != note.noteId){
            //     console.warn("can't update a file you aren't in (at the moment)");
            //     return;
            // }

            // 

            let ha = note.hist.start("m-sync");
            if(!ha){
                console.warn("failed to create multiplayer sync hist action");
                return;
            }
            ha.noServerCall = true;
            for(const s of data.states2){
                ha.changes.push(s);
            }
            ha.finish();
            console.log("-----apply");
            await ha.undoredo("redo"); // <-- can we just force a redo outside of the timeline structure xDD -- guess not xD

            // for(const s of data.states){
            //     let par = note.blockMap.get(s.bid);
            //     if(!par){
            //         console.warn("MP-U:","no parent found",s.bid); // <-- hopefully can fix this in the future with temp blocks
            //         continue;
            //     }
            //     // par.addChildBeforeIndex();
            // }
        });

        socket.on("m_addChange",async (data:Ret_M_AddChange)=>{
            console.log("m_addChange",data);
            
            if(!data) return;
            if(!data.change) return; // <-- just in case
            if(!data.preStates){
                console.error("there wasn't any preStates???"); // <-- not sure if some are valid despite not having preStates
                return;
            }

            const fs = useFileStore();

            const workspaces = [...new Set(fs.openedFiles.map(v=>v.ws instanceof RemoteWorkspace && v.ws.meta ? v.ws : undefined).filter(v=>!!v))];
            const w = workspaces.find(v=>v.meta!.owner == data.owner && v.meta!.wid == data.wid);
            if(!w){
                console.warn("couldn't find workspace for multiplayer update",data.owner,data.wid);
                return;
            }
            const f = fs.openedFiles.find(v=>v.ws.id == w.id && v.path == data.path);
            if(!f){
                console.warn("couldn't find file for multiplayer update",data.owner,data.wid,data.path);
                return;
            }

            const note = f.data;
            if(!(note instanceof Note)){
                console.warn("file wasn't a NOTE for multiplayer update",data.owner,data.wid,data.path,note);
                return;
            }

            // RUN the change... -- this is done using the history system so that it automatically works for all types and with any future custom types
            console.log("----CHANGE",data.change);

            let hist2 = new Hist(note);
            // await hist2.savePreStates();

            for(const [bid,state] of data.preStates){
                hist2.preStates.set(bid,state);
            }
            
            hist2.started = true;
            let ha = hist2.start("m-sync");
            if(!ha){
                console.warn("failed to create multiplayer sync hist action");
                return;
            }
            ha.noServerCall = true;
            ha.changes.push(data.change);
            ha.finish();
            console.log("-----apply");
            await ha.undoredo(data.way);
        });
    }
    connectSocket();

    // 

    async function login(username:string,password:string){
        const res = await httpReq<{token:string,user:UserMeta}>("POST","login",{
            body:{
                username,
                password
            },
            retType:"json",
            cat:"network"
        });
        if(!res) return res;
        if(!res.ok || !res.data) return res;

        console.log(":: login",res.data);
        localStorage.setItem("umm_token",res.data.token);
        localStorage.setItem("umm_username",res.data.user.username);

        token.value = res.data.token;
        user.value = res.data.user;
        
        connectSocket();
        return res;
    }
    async function signup(username:string,displayName:string,password:string){
        const res = await httpReq<{token:string,user:UserMeta}>("POST","signup",{
            body:{
                username,
                displayName,
                password
            },
            retType:"json",
            cat:"network"
        });
        if(!res) return;
        if(!res.ok || !res.data) return;

        console.log(":: signup",res.data);
        localStorage.setItem("umm_token",res.data.token);
        localStorage.setItem("umm_username",res.data.user.username);

        token.value = res.data.token;
        user.value = res.data.user;
        
        connectSocket();
        return res;
    }
    async function logout(){
        token.value = undefined;
        user.value = undefined;
        localStorage.removeItem("umm_token");
        localStorage.removeItem("umm_username");
        if(socket) socket.disconnect();

        console.log(":: logged out");
    }
    
    // 
    
    function $reset(){
        online.value = false;
    }
    
    return {
        online,
        token,
        user,

        loggedIn,
        connected,
        connecting,

        // settings/options
        emitRealtimeEvents,
        // 

        socket,

        login,
        logout,
        signup,
        
        $reset
    };
});

setTimeout(()=>{
    (window as any).NS = useNetworkStore();
},500);

// 

// function openLoginMenu(username:Ref<string>,displayName:Ref<string>,password:Ref<string>,submit:()=>Promise<void|Awaited<ReturnType<typeof httpReq>>>){
export function openLoginMenu(username:Ref<string>,displayName:Ref<string>,password:Ref<string>){
    const ns = useNetworkStore();
    const gs = useGlobalStore();
    
    const submitLogin = async ()=>{
        let data = await ns.login(username.value,password.value);
        // console.log("LOGIN DATA",data);
        return data;
    };
    
    let m:Menu = {
        header:{
            title:"Log In"
        },
        pos:{
            type:"mouse"
        },
        size:{

        },
        layout:{
            type:"list",
            dir:"v",
            list:[
                {
                    type:"entry",
                    inputType:"text",
                    label:"Username",
                    vModel:username
                },
                {
                    type:"entry",
                    inputType:"password",
                    label:"Password",
                    vModel:password
                }
            ]
        },
        footer:{
            btns:[
                {
                    label:"Close",
                    onclick:()=>{}
                },
                {
                    label:"Log In",
                    type:"accent",
                    onclick:async (ctx)=>{
                        let res = await submitLogin();
                        ctx.dontCloseAfter = true;
                        if(!res) return;
                        if(res.data){
                            ctx.dontCloseAfter = false;
                        }
                        else{
                            alert("Failed to login: "+res?.text);
                        }
                    }
                }
            ]
        },
        onclose:()=>{
            username.value = "";
            displayName.value = "";
            password.value = "";
        }
    };

    gs.menus.add(m);
}

export function openSignupMenu_refs(username:Ref<string>,displayName:Ref<string>,password:Ref<string>){
    const ns = useNetworkStore();
    const gs = useGlobalStore();
    
    const submitSignup = async ()=>{
        if(!username.value) return alert("No username");
        if(username.value.length > 42) return alert("Username too long; max 42 characters");

        if(!displayName.value) return alert("No display name");
        if(displayName.value.length > 42) return alert("Display name is too long; max 42 characters");

        if(!password.value) return alert("No password");
        if(password.value.length < 4) return alert("Password must be at least 4 characters");

        let data = await ns.signup(username.value,displayName.value,password.value);
        // console.log("SIGNUP DATA",data);
        return data;
    };
    
    let m:Menu = {
        header:{
            title:"Sign Up"
        },
        pos:{
            type:"mouse"
        },
        size:{

        },
        layout:{
            type:"list",
            dir:"v",
            list:[
                {
                    type:"entry",
                    inputType:"text",
                    label:"Username",
                    vModel:username
                },
                {
                    type:"entry",
                    inputType:"text",
                    label:"Display Name",
                    vModel:displayName
                },
                {
                    type:"entry",
                    inputType:"password",
                    label:"Password",
                    vModel:password
                }
            ]
        },
        footer:{
            btns:[
                {
                    label:"Close",
                    onclick:()=>{}
                },
                {
                    label:"Sign Up",
                    type:"accent",
                    onclick:async (ctx)=>{
                        let res = await submitSignup();
                        ctx.dontCloseAfter = true;
                        if(!res) return;
                        if(res.data){
                            ctx.dontCloseAfter = false;
                        }
                        else{
                            alert("Failed to login: "+res?.text);
                        }
                    }
                }
            ]
        },
        onclose:()=>{
            username.value = "";
            displayName.value = "";
            password.value = "";
        }
    };

    gs.menus.add(m);
}

export function openSignupMenu(){
    const username = ref("");
    const displayName = ref("");
    const password = ref("");

    openSignupMenu_refs(username,displayName,password);
}

export function openAddRemoteWorkspaceMenu(){
    const ns = useNetworkStore();
    const gs = useGlobalStore();
    
    if(!ns.online){
        alert("You must be online and logged in to create a Remote Workspace");
        return false;
    }

    const name = ref("");
    const submit = async ()=>{
        return createRemoteWorkspace({
            name:name.value
        });
    };

    let m:Menu = {
        header:{
            title:"Create Remote Workspace"
        },
        pos:{type:"center"},
        size:{},
        layout:{
            type:"list",
            dir:"v",
            list:[
                {
                    type:"entry",
                    label:"Name",
                    inputType:"text",
                    vModel:name
                }
            ]
        },
        footer:{
            btns:[
                {
                    label:"Join",
                    marginRight:"auto",
                    onclick:async (ctx)=>{
                        ctx.dontCloseAfter = true;
                        openJoinRemoteWorkspaceMenu();
                    }
                },
                {
                    label:"Close",
                    onclick:()=>{}
                },
                {
                    label:"Create",
                    type:"accent",
                    onclick:async (ctx)=>{
                        const res = await submit();
                        if(!res || !res.ok){
                            ctx.dontCloseAfter = true;
                            // alert("Failed to create remote workspace: "+res?.text);
                        }
                        else{
                            console.log(":: successfully created remote workspace",res.data);
                        }
                    }
                }
            ]
        },
        onclose:()=>{
            name.value = "";
        }
    };
    gs.openMenu(m);

    return true;
}

export function openJoinRemoteWorkspaceMenu(){
    const ns = useNetworkStore();
    const gs = useGlobalStore();
    
    if(!ns.online){
        alert("You must be online and logged in to join a Remote Workspace");
        return false;
    }

    const owner = ref("");
    const wid = ref("");

    const submit = async ()=>{
        let w = await RemoteWorkspace.openByPartialMeta(owner.value,wid.value,{});
        return w;
    };

    let m:Menu = {
        header:{
            title:"Join Remote Workspace"
        },
        pos:{type:"center"},
        size:{},
        layout:{
            type:"list",
            dir:"v",
            list:[
                {
                    type:"entry",
                    label:"Owner Username",
                    inputType:"text",
                    vModel:owner
                },
                {
                    type:"entry",
                    label:"Workspace ID",
                    inputType:"text",
                    vModel:wid
                }
            ]
        },
        footer:{
            btns:[
                {
                    label:"Close",
                    onclick:()=>{}
                },
                {
                    label:"Join",
                    type:"accent",
                    onclick:async (ctx)=>{
                        const res = await submit();
                        if(!res) ctx.dontCloseAfter = true;
                        else console.log(":: successfully created remote workspace",res);

                        gs.closeAllMenus(); // <-- TMP maybe?
                    }
                }
            ]
        }
    };
    gs.openMenu(m);

    return true;
}
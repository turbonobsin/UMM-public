export type RecentFolder = {
    id:string; // folder handle's id
    handle:FileSystemDirectoryHandle;
    openedDate:number; // timestamp when last opened
    pinned?:boolean;
};

export class DB{
    private db:IDBDatabase|undefined = undefined;

    async init(){
        return new Promise<void>((resolve,reject)=>{
            const req = indexedDB.open("UMM_DB",1);

            req.addEventListener("upgradeneeded",e=>{
                const db = req.result;

                const store = db.createObjectStore("recent_workspaces",{keyPath:"id"});
                store.createIndex("openedDate","openedDate");
            });

            req.addEventListener("success",e=>{
                this.db = req.result;
                console.log("loaded db");
                resolve();
            });

            req.addEventListener("error",e=>{
                reject(req.error);
            });
        });
    }

    async upsertFolder(folder:RecentFolder){
        if(!this.db) throw new Error("DB not initialized");

        let tx = this.db.transaction("recent_workspaces","readwrite");
        let store = tx.objectStore("recent_workspaces");
        store.put(folder);

        return new Promise<void>((resolve,reject)=>{
            tx.oncomplete = ()=>{
                resolve();
            };
            tx.onerror = ()=>{
                reject(tx.error);
            };
        });
    }

    async removeFolder(id:string){
        if(!this.db) throw new Error("DB not initialized");

        let tx = this.db.transaction("recent_workspaces","readwrite");
        let store = tx.objectStore("recent_workspaces");
        store.delete(id);

        return new Promise<void>((resolve,reject)=>{
            tx.oncomplete = ()=>{
                resolve();
            };
            tx.onerror = ()=>{
                reject(tx.error);
            };
        });
    }

    async getAllSorted(){
        if(!this.db) throw new Error("DB not initialized");

        let tx = this.db.transaction("recent_workspaces","readonly");
        let store = tx.objectStore("recent_workspaces");
        let index = store.index("openedDate");

        let req = index.getAll();

        return new Promise<RecentFolder[]>((resolve,reject)=>{
            req.onsuccess = ()=>{
                let results = (req.result as RecentFolder[]).sort((a,b)=>{
                    // pinned first
                    if(a.pinned && !b.pinned) return -1;
                    if(!a.pinned && b.pinned) return 1;

                    // then by openedDate
                    return b.openedDate - a.openedDate;
                });
                resolve(results);
            };
            req.onerror = ()=>{
                reject(req.error);
            };
        });
    }

    async getMostRecent(): Promise<RecentFolder|undefined>{
        const all = await this.getAllSorted();
        return all[0];
    }
}

export const db = new DB();
// db.init(); // start init of DB

// 

export class FolderManager{
    static async openFolder(){
        try{
            const handle = await showDirectoryPicker({
                id:"workspace",
                mode:"readwrite",
                startIn:"documents"
            });
            console.log(handle);
            await this.saveFolder(handle);
            
            return handle;
        }
        catch(e){
            console.error("folder open cancelled or failed",e);
            return;
        }
    }

    static async saveFolder(handle:FileSystemDirectoryHandle){
        let id = await this.getFolderId(handle);

        const folder:RecentFolder = {
            id,
            handle,
            openedDate:Date.now()
        };

        console.log(":: saved folder to DB:",folder.handle.name);

        await db.upsertFolder(folder);

        return folder;
    }

    static async getRecentFolders(){
        try{
            return db.getAllSorted();
        }
        catch(e){
            console.error("failed to get recent folders");
            return [];
        }
    }

    static async getMostRecentFolder(){
        try{
            return db.getMostRecent();
        }
        catch(e){
            return;
        }
    }

    static async getFolderId(handle:FileSystemDirectoryHandle){
        // let perm = await handle.queryPermission({mode:"readwrite"});
        // return perm as string;
        return handle.name;
    }

    static async cleanupInvalidFolders() {
        // too buggy -- when reloading the browser, the recents list is gone
        return;
        
        const all = await db.getAllSorted();

        for (const folder of all) {
            const valid = await isHandleValid(folder.handle);
            if (!valid && !folder.pinned) {
                try{
                    await db.removeFolder(folder.id);
                }
                catch(e){
                    console.error("failed to delete recent folder",e);
                }
            }
        }
    }

    static async togglePin(id:string,pinned?:boolean){
        const all = await db.getAllSorted();
        const folder = all.find(v=>v.id === id);
        if(!folder){
            console.warn("couldn't find folder to toggle pin on");
            return;
        }

        if(pinned == undefined) folder.pinned = !folder.pinned;
        else folder.pinned = pinned;

        await db.upsertFolder(folder);
    }

    static async removeFolder(id:string){
        try{
            await db.removeFolder(id);
            return true;
        }
        catch(e){
            console.error("failed to remove folder from recent workspaces list",e);
            return false;
        }
    }
}

export async function ensurePermission(handle:FileSystemDirectoryHandle){
    const opts = { mode: "readwrite" as const };

    // Check existing permission
    const perm = await handle.queryPermission(opts);
    if (perm === "granted") return true;

    // Request permission if needed
    const req = await handle.requestPermission(opts);
    return req === "granted";
}

export async function isHandleValid(handle:FileSystemDirectoryHandle){
    try {
        await ensurePermission(handle);
        for await (const _ of handle.entries()) {
            break;
        }
        return true;
    }
    catch {
        return false;
    }
}

// async function scanFolderMetadata(handle:FileSystemDirectoryHandle): Promise<Partial<RecentFolder>> {
async function scanFolderMetadata(handle:FileSystemDirectoryHandle) {
  let fileCount = 0;
  let folderCount = 0;
  let sizeBytes = 0;

  for await (const [name, entry] of handle.entries()) {
    if (entry.kind === "file") {
      fileCount++;
    //   const file = await entry.getFile();
    //   sizeBytes += file.size;
    } else if (entry.kind === "directory") {
      folderCount++;
    }
  }

  return { fileCount, folderCount, sizeBytes };
}

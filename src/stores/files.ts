import type { OpenedFile } from "@/files/opened_files";
import { defineStore } from "pinia";
import { ref, shallowRef } from "vue";
import { useGlobalStore } from "./global";
import { removeFromList } from "@/util";
import { resolvePath } from "@/file_system";

export interface FileOpenable{
    onFileSelected:()=>void;
    onFileClosed:()=>void;
}

export type GenericOpenableFile = OpenedFile<void | FileOpenable>;

export function setFileSaved(file:GenericOpenableFile,v:boolean){
    file.saved = v;

    // tell the server that it's saved
    file.ws.onFileSaveChange(file.path,v); // <-- alert the server
}

export const useFileStore = defineStore("files",()=>{
    // const openedFiles = shallowRef<OpenedFile<any>[]>([]);
    const openedFiles = ref<GenericOpenableFile[]>([]);
    const activeFile = ref<GenericOpenableFile>();

    function openFile<T extends GenericOpenableFile>(f:T):T{
        const gs = useGlobalStore();
        if(gs.ws?.id != f.ws.id){
            gs.ws = f.ws;
        }
        
        if(!openedFiles.value.some(v=>v.path == f.path)){
            openedFiles.value.push(f);
            f.ws.onFileOpen(f.path,f.saved); // <-- alert the server (if it was newly added?)
        }
        activeFile.value = f;

        f.ws.onFileView(f.path); // <-- alert the server (should this run for even when onFileOpen was called?)

        if(f.data) f.data.onFileSelected();

        return activeFile.value as T;
    }

    function closeFile(f:GenericOpenableFile){
        let {i} = removeFromList(openedFiles.value,f);
        if(i != -1 && activeFile.value?.path == f.path){
            if(i == 0) activeFile.value = openedFiles.value[0];
            else activeFile.value = openedFiles.value[i-1];
        }
        
        if(f.data) f.data.onFileClosed();

        f.ws.onFileClose(f.path); // <-- alert the server
    }

    // For Explorer2

    const explorerPath = ref("");
    const explorerRightPath = ref("");
    const explorerMode = ref<"single"|"double">("single");
    const explorerLoading = ref(false);

    function gotoFolder(fullPath:string){
        if(explorerMode.value == "double"){
            let [folderPath,name] = resolvePath(fullPath);
            explorerPath.value = folderPath;
            explorerRightPath.value = fullPath;
        }
        else{
            explorerPath.value = fullPath;
        }
    }

    // 

    function $reset(){
        openedFiles.value = [];
        activeFile.value = undefined;
        explorerPath.value = "";
        explorerRightPath.value = "";
    }

    return {
        openedFiles,
        activeFile,

        openFile,
        closeFile,

        explorerPath,
        explorerRightPath,
        gotoFolder,
        explorerMode,
        explorerLoading,

        $reset
    };
});

setTimeout(()=>{
    (window as any).FS = useFileStore();
},500);
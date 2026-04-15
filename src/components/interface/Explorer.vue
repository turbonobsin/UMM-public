<script setup lang="ts">
import { FItem, joinPath, LocalWorkspace, normalizePath, resolveFileName, splitPath, Workspace, type DirObj, type FItemKind } from '@/file_system';
import { useGlobalStore } from '@/stores/global';
import { createBlankTextBlock, cursor, Note, removeFromList, removeFromListPred, wait, zws } from '@/util';
import { computed, onMounted, ref, watch } from 'vue';
import Icon from '../Icon.vue';
import { db, FolderManager, type RecentFolder } from '@/db';
import IconButton from '../util/IconButton.vue';
import JSZip from '@progress/jszip-esm';
import { getIcon, getIconData } from '@/file_icon_reg';
import FileItemIcon from './explorer/FileItemIcon.vue';
import { setFileSaved, useFileStore } from '@/stores/files';
import type { OpenedFile } from '@/files/opened_files';

const gs = useGlobalStore();
const fs = useFileStore();

const currentPath = ref("");
const currentFileName = ref("");
// watch(currentPath,v=>{
//     currentPath.value = normalizePath(v);
// });

function gotoPath(path:string){
    currentPath.value = normalizePath(path);
}
function gotoFolder(name:string){
    currentPath.value = normalizePath(normalizePath(currentPath.value) + "/" + name);
}
function goUpLevel(){
    let split = splitPath(currentPath.value);
    split.pop();
    gotoPath(split.join("/"));
}

// 

// const currentItems = ref<FItem[]>([]);
const currentItems = ref<DirObj[]>([]);

async function loadItems(){
    if(!gs.ws){
        currentItems.value = [];
        return;
    }

    let list = await gs.ws.readdir(currentPath.value);

    let value:Record<FItemKind,number> = {
        'link':-1,
        'folder':0,
        'file':1,
    };
    currentItems.value = list.sort((a,b)=>{
        let dif = value[a.type] - value[b.type];
        if(dif == 0){
            dif = a.name.localeCompare(b.name);
        }

        return dif;
    });
}

async function tempOpenFile(name:string){
    if(!gs.ws) return;

    currentFileName.value = name;
}

watch(currentFileName,async v=>{
    if(!gs.ws) return;
    // let n = cursor.note;

    let contents = await gs.ws.openFile(normalizePath(currentPath.value+"/"+currentFileName.value));
    if(!contents){
        console.warn("contents not found");
        return;
    }

    let oldNote = cursor.note;
    
    let n = new Note();
    if(n.file) setFileSaved(n.file,true);
    n.ws = gs.ws;
    // n.path = joinPath(currentPath.value,currentFileName.value);
    await n.clear();
    // gs.openFiles.splice(0,gs.openFiles.length-1); // delete all but last

    let newFile:OpenedFile<Note> = {
        ws:gs.ws,
        path:joinPath(currentPath.value,currentFileName.value),
        data:n,
        name:currentFileName.value,
        saved:true,
        contents:contents
    };

    if(oldNote){
        // removeFromList(gs.openFiles,oldNote,n);
        // removeFromListPred(fs.openedFiles,item=>(item.data instanceof Note ? (item.data.noteId == oldNote.noteId) : false),newFile);
        // removeFromListPred(fs.openedFiles,item=>(item.data instanceof Note ? (item.data.noteId == oldNote.noteId) : false));
        // fs.openedFiles.push(newFile);
    }
    else{
        // gs.openFiles.unshift(n);
        // fs.openedFiles.unshift(newFile);
        // console.log("adding new file");
    }

    n.file = newFile;
    fs.openFile(newFile);
    
    if(!n) return;

    cursor.attachToNote(n);

    // console.log(":: opening file",content);
    // console.log(":: opening file",content.name,content.type);
    let td = new TextDecoder();
    // console.log("text:",td.decode(content.data))

    // let n = new Note(undefined);
    // replaceNote(n);

    // 
    // n.lines.splice(0,n.lines.length);
    // cursor.clearSel(true);

    let time = performance.now();

    if(currentFileName.value.endsWith(".umm")){
        console.log("using umm package parser");
        try{
            // console.warn(":: starting parsing of note");

            let zip = await new JSZip().loadAsync(contents.data);
            let dataJson = await zip.file("data.json").async("string");
            
            let data = JSON.parse(dataJson);
            await n.parseNote(data);
            console.log(":: successfully parsed note",performance.now()-time);
        }
        catch(e){
            console.warn("failed to parse note",e);
        }
    }
    else if(currentFileName.value.endsWith(".json")){
        console.log("using umm json parser");
        try{
            // console.warn(":: starting parsing of note");
            let data = JSON.parse(td.decode(contents.data));
            await n.parseNote(data);
            console.log(":: successfully parsed note",performance.now()-time);
        }
        catch(e){
            console.warn("failed to parse note",e);
        }
    }
    else{
        let b = createBlankTextBlock(n,td.decode(contents.data) ?? zws);
        n.lines.push(b);
        await b.focusStart();
    }
});

async function openNewFolder(){
    // let w = gs.ws;
    // console.log("w",w);
    // if(!w) return;
    
    return await LocalWorkspace.openPrompt();
}

watch(currentPath,v=>{
    console.log("changed current path",v);
    loadItems();
});

watch(()=>gs.ws,async (v,old)=>{
    console.log("changed ws");
    
    currentPath.value = "";
    currentFileName.value = "";
    
    loadItems();

    // if(gs.ws && old != undefined){
    if(gs.ws && Workspace.autoLoadFirstFile && false){ // <-- TEMP: auto select the first file found
        // if successful... then open the first file
        let items = await gs.ws?.readdir("") ?? [];
        let found = false;
        for(const f of items){
            if(f.type == "file"){
                currentFileName.value = f.name;
                found = true;
                break;
            }
        }
        let n = cursor.note;
        if(!found && n){
            await n?.clear();
        }
    }
});

// recent workspace folders
const recentFolders = ref<RecentFolder[]>([]);
async function getRecentFolders(){
    recentFolders.value = await FolderManager.getRecentFolders();
    console.log("get recent folders...",recentFolders.value.length);
}
onMounted(()=>{
    getRecentFolders();
});

async function openFolder(f:RecentFolder){
    let w = gs.ws;
    if(w){
        if(w instanceof LocalWorkspace){
            if(await w.handle?.isSameEntry(f.handle)){
                console.warn("can't open the same");
                return;
            }
        }
    }
    await LocalWorkspace.openFromHandle(f.handle);

    // vvv - tmp: just to refresh the preview for now
    // await getRecentFolders();
}

async function removeFolder(id:string){
    await FolderManager.removeFolder(id);
    await getRecentFolders();
}

watch(cursor._updateExplorerFilesFlag,v=>{
    if(!v) return;
    v = false;

    loadItems();
});

</script>

<template>
    <div class="explorer">
        <div v-if="gs.ws">
            <h4>{{ gs.ws.getName() }}</h4>
            <!-- <h5>[{{ currentPath }}]</h5> -->
            <hr>
            <div>
                <button @click="loadItems">Reload</button>
                <button @click="goUpLevel">Up</button>
                <br>
                <input type="text" class="path" v-model="currentPath">
            </div>
            <div class="items">
                <div v-if="currentItems.length == 0">No items.</div>
                <div v-for="item in currentItems">
                    <div class="item fitem folder-item" v-if="item.type == 'folder'" @mousedown="gotoFolder(item.name)">
                        <Icon icon="folder"></Icon>
                        <span class="fitem-label">{{ item.name }}</span>
                    </div>
                    <!-- <div :class="['item fitem','file-item',{active:currentFileName == item.name}]" v-else @mousedown="tempOpenFile(item.name)"> -->
                    <div :class="['item fitem','file-item',{active:fs.activeFile?.path == joinPath(currentPath,item.name)}]" v-else @mousedown="tempOpenFile(item.name)">
                        <!-- <Icon icon="ink_pen"></Icon> -->
                        <!-- <Icon icon="ink_marker"></Icon> -->
                        <!-- <Icon icon="ink_highlighter"></Icon> -->
                        <!-- <Icon icon="gesture"></Icon> -->
                        <!-- <Icon icon="shape_line"></Icon> -->
                        <!-- <Icon icon="design_services"></Icon> -->
                        <!-- <Icon icon="architecture"></Icon> -->

                        <!-- <Icon icon="note_stack"></Icon> -->
                        <!-- <Icon icon="music_note"></Icon> -->
                        <!-- <Icon icon="music_note_2"></Icon> -->
                        <!-- <Icon class="fitem-icon" :icon="getIcon(item.name)"></Icon> -->
                        <FileItemIcon class="fitem-icon" :data="getIconData(item.name)"></FileItemIcon>
                        <!-- <Icon icon="notes"></Icon> -->
                        <!-- <Icon icon="asterisk"></Icon> -->

                        <!-- <Icon icon="shapes"></Icon> -->
                        <!-- <Icon icon="ink_highlighter_move"></Icon> -->
                        <span class="fitem-label">{{ item.name }}</span>
                    </div>
                </div>
            </div>
        </div>
        <div v-else>
            <p>No Workspace Opened Yet</p>
        </div>
        <hr>
        <div>
            <button @click="openNewFolder">Open Folder</button>
            <h5>
                <div>Recent folders ({{ recentFolders.length }})</div>
                <button @click="getRecentFolders">Check</button>
            </h5>
            <div :class="['item witem',{active:gs.ws?.isSameFolder(f)}]" v-for="f in recentFolders" @click="openFolder(f)">
                <div>{{ f.handle.name }}</div>
                <small>{{ new Date(f.openedDate).toLocaleString([],{dateStyle:'short',timeStyle:'short'}) }}</small>
                <IconButton icon="remove" @click="removeFolder(f.id)"></IconButton>
            </div>
        </div>
    </div>
</template>

<style scoped>

.fitem-label{
    /* opacity:0.7; */
    /* opacity:0.5; */
    font-size:14px;
    color:var(--color-text-soft);
}

.item{
    padding:4px 8px;
    font-size:15px;
    border-radius:3px;
    cursor:pointer;
    display:grid;
    grid-template-columns:auto 1fr;
    gap:5px;
    align-items:center;
    /* color:lightgray; */
    /* opacity:0.5; */
    /* font-weight:bold; */
}
.item:hover{
    /* background-color:rgba(255,255,255,0.35); */
    background-color:var(--color-bg-soft);
}
.item.active{
    /* background-color:rgba(30,144,255,0.35); */
    background-color:var(--color-bg-mute);
}
.folder-item{

}
.file-item{

}

.witem{
    grid-template-columns:unset;
    grid-template-rows:repeat(auto);
}

.path{
    width:100%;
}

.items{
    min-height:120px;
}

.explorer{
    /* width:180px; */
    width:250px;
    min-height:500px;
    border-right:solid 1px var(--color-border);
    /* background-color:var(--color-bg-soft); */
    background-color:var(--color-bg);
    padding:20px;
    /* border-radius:10px; */
    /* margin-bottom:0px; */
    /* margin-top:20px; */

    /* position:fixed; */
    z-index:3;
    top:50px;
    /* max-height:calc(100vh - 55px); */
    height:100%;
    overflow:auto;
    overflow-x:hidden;

    /* position:sticky; */
    /* top:0; */
    align-self:start;

    /*box-shadow:var(--shadow-right);*/
}

</style>
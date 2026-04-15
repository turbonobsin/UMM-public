<script setup lang="ts">
import { computed, ref, watch, watchEffect, type Ref } from 'vue';
import ExplorerSubPane from './ExplorerSubPane.vue';
import { useFileStore } from '@/stores/files';
import { joinPath, type DirObj, type FItemKind } from '@/file_system';
import { useGlobalStore } from '@/stores/global';
import { addFile, cursor, wait } from '@/util';
import ExplorerPath from './ExplorerPath.vue';
import IconButton from '@/components/util/IconButton.vue';
import DropdownButton from '@/components/util/DropdownButton.vue';
import type { DropdownCont } from '@/components/composables/dropdown';

const fs = useFileStore();
const gs = useGlobalStore();

const leftItems = ref<DirObj[]>([]);
const rightItems = ref<DirObj[]>([]);

let lastLeftUpdate = 0;
let lastRightUpdate = 0;

// const rightPath = computed(()=>{
//     return fs.explorerRightPath; // temp for now bc i don't really know how to efficiently compute it
// });

async function leftUpdate(){
    lastLeftUpdate = performance.now();
    await loadItems(leftItems,fs.explorerPath);
}
async function rightUpdate(){
    if(fs.explorerRightPath == ""){
        rightItems.value = [];
        return;
    }
    lastRightUpdate = performance.now();
    await loadItems(rightItems,fs.explorerRightPath);
}

watchEffect(()=>{
    leftUpdate();
});
watchEffect(()=>{
    rightUpdate();
});

watch(cursor._updateExplorerFilesFlag,async v=>{
    if(!v) return;
    // v = false;
    cursor._updateExplorerFilesFlag.value = false;

    await leftUpdate();
    await rightUpdate();
});

async function loadItems(refList:Ref<DirObj[]>,path:string){
    if(!gs.ws){
        refList.value = [];
        fs.explorerLoading = false;
        return;
    }

    let start = performance.now();
    console.warn("try to get....",path);

    refList.value = [];
    fs.explorerLoading = true;

    let list = await gs.ws.readdir(path);
    // await wait(1500); // DEBUG
    // await wait(500); // DEBUG

    fs.explorerLoading = false;

    if(lastLeftUpdate > start){
        // there was a more recent one sense this check
        return;
    }

    let value:Record<FItemKind,number> = {
        'link':-1,
        'folder':0,
        'file':1,
    };
    refList.value = list.sort((a,b)=>{
        let dif = value[a.type] - value[b.type];
        if(dif == 0){
            dif = a.name.localeCompare(b.name);
        }

        return dif;
    });

    const alwaysLoadDemo = localStorage.getItem("DEBUG") == "true";

    if(path == ""){
        if((refList.value.length == 0 || alwaysLoadDemo) && fs.openedFiles.length == 0){
            // if it's empty when you open then open the demo note...
            // addFile(true);
            addFile(false); // <-- let's do the blank note instead
        }
    }
}

function folderDropdown():DropdownCont{
    let submit = async (text:string)=>{
        if(!gs.ws) return;
        let newPath = joinPath(fs.explorerPath,text);
        console.log("...creating folder",`[${fs.explorerPath}] [${text}] [${newPath}]`);
        if(await gs.ws.pathExists(newPath)){
            alert("Path already exists");
            return;
        }
        let res = await gs.ws.writeFolder(newPath);
        if(!res){
            alert(`Failed to create folder at path:\n${newPath}`);
        }
        console.log("Folder created successfully",newPath);
        cursor.updateExplorerFiles();
    };
    
    return {
        x:0,
        y:0,
        hitBg:true,
        minWidth:"auto",
        list:[
            {
                type:"multi",
                multiItems:[
                    {
                        type:"input",
                        width:"180px",
                        noShrink:true,
                        id:"folder-inp",
                        submitBtn:{},
                        submitData:{
                            placeholder:"Name..."
                        },
                        onsubmit:(text,close)=>{
                            close();
                            submit(text);
                        }
                    },
                    // {
                    //     icon:"check",
                    //     iconOnly:true,
                    //     onclick:(item,ctx)=>{
                    //         let inp = document.getElementById("folder-inp") as HTMLInputElement;
                    //         if(!inp) return;
                    //         submit(inp.value);
                    //     }
                    // }
                ]
            }
        ]
    };
}

</script>

<template>
    <!-- <div class="explorer2-wrapper"> -->
        <div class="explorer2">
            <div class="create-buttons">
                <IconButton icon="add" @mousedown.left="addFile(false)" type="accent">Note</IconButton>
                <DropdownButton :dd="folderDropdown()">
                    <template #button="{open}">
                        <IconButton icon="create_new_folder" @mousedown.left="open">Folder</IconButton>
                    </template>
                </DropdownButton>
            </div>
            <ExplorerPath :path="fs.explorerPath"></ExplorerPath>
            <div class="sub-panes">
                <ExplorerSubPane :list="leftItems" :path="fs.explorerPath" mode="folders" :class="{'left-pane':true,'has-right-pane':rightItems.length != 0}"></ExplorerSubPane>
                <ExplorerSubPane v-if="rightItems.length != 0" class="right-pane" :list="rightItems" :path="fs.explorerRightPath" mode="all"></ExplorerSubPane>
            </div>
        </div>
    <!-- </div> -->
</template>

<style scoped>

.create-buttons{
    gap:5px;
    margin:5px;
    display:grid;
    grid-template-columns:1fr 1fr;
    align-items:center;
    /* margin-top:auto; */
}
.create-buttons :deep(.icon-btn){
    width:100% !important;
    padding:10px 20px;
}

/*  */

.explorer2-wrapper{
    position:relative;
    /* overflow:hidden; */
    /* width:max-content; */
    /* height:100%; */
    /* display:grid; */
    /* grid-template-columns:1fr 1fr; */
}
.explorer2{
    /* width:250px; */
    /* min-height:500px; */
    background-color:var(--color-bg);
    /* padding:20px; */

    --w:230px;
    width:var(--w);
    
    z-index:3;
    top:50px;
    height:100%;
    overflow:auto;
    overflow-x:hidden;

    align-self:start;

    display:grid;
    /* grid-template-rows:auto 1fr auto; */
    grid-template-rows:auto auto 1fr;
}

.sub-panes{
    display:grid;
    grid-template-columns:1fr;
    overflow:hidden;
    position:relative;
}
.explorer2:hover .sub-panes{
    grid-template-columns:auto auto;
}

.left-pane.has-right-pane{
    display:none !important;
}
.explorer2:hover .left-pane{
    display:block !important;
}

.right-pane{
    /* opacity:0; */
    /* display:none; */
    pointer-events:none;
    /* transition:opacity 0.1s; */
    transition:opacity 0.1s cubic-bezier(0.215, 0.610, 0.355, 1);
    border-left:solid 1px var(--color-border);
}
.explorer2:hover .right-pane{
    opacity:1;
    display:block;
    pointer-events:all;
}

</style>
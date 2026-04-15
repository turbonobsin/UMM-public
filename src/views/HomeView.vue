<script setup lang="ts">
import FileLayoutManager from '@/components/files_layouts/FileLayoutManager.vue';
import Header from '@/components/Header.vue';
import Icon from '@/components/Icon.vue';
import ActivityBar from '@/components/interface/activity_bar/ActivityBar.vue';
import ContextTreePanel from '@/components/interface/debug/ContextTreePanel.vue';
import Explorer from '@/components/interface/Explorer.vue';
import Explorer2 from '@/components/interface/explorer/Explorer2.vue';
import HistoryPanel from '@/components/interface/history/HistoryPanel.vue';
import Toolbar from '@/components/interface/toolbar/Toolbar.vue';
import MainHeader from '@/components/interface/ui/MainHeader.vue';
import TestEditor from '@/components/TestEditor.vue';
import IconButton from '@/components/util/IconButton.vue';
import { LocalWorkspace } from '@/file_system';
import { useFileStore } from '@/stores/files';
import { supportsLocalWorkspaces, useGlobalStore } from '@/stores/global';
import { openAddRemoteWorkspaceMenu, openLoginMenu, openSignupMenu, openSignupMenu_refs, useNetworkStore } from '@/stores/network';
// import { note } from '@/util';
import { cursor, Note } from '@/util';
import { onMounted, ref, useTemplateRef } from 'vue';

const gs = useGlobalStore();
const fs = useFileStore();
const ns = useNetworkStore();

const colorList = ref([
    // "red",
    "var(--color-accent)",
    "var(--color-text)",
    "teal",
    "green",
    "orange",
    "yellow",
    "dodgerblue"
]);

async function addLocal(){
    let w = await LocalWorkspace.openPrompt();
    if(!w) return;

    // if(!fs.openedFiles.some(v=>{
    //     if(v.data instanceof Note){
    //         if(v.data.noteId == note.noteId) return true;
    //     }
    //     return false;
    // })){
    //     fs.openFile({
    //         data:note,
    //         name:note.getFileName(),
    //         path:"",
    //         saved:false,
    //         ws:w,
    //         contents:{
    //             data:new ArrayBuffer(0),
    //             name:"",
    //             type:"file"
    //         }
    //     });
    // }
}

// center the center cont's editor
const centerCont = useTemplateRef("center-cont"); // vvv - disabled for now
if(false) setInterval(()=>{
    // const c = editorCont.value?.parentElement?.parentElement;
    const c = centerCont.value;
    if(!c) return;

    let r = c.getBoundingClientRect();
    let contCenter = r.left + r.width/2;
    let center = innerWidth/2;
    let off = center - contCenter;
    // let off = r.left;
    c.style[off < 0 ? 'paddingRight' : 'paddingLeft'] = `${Math.abs(off)}px`;
    // c.style.marginLeft = `${off}px`;
    // c.style.translate = `${off}px 0px`;
},500);


</script>

<template>
    <div class="home">
        <!-- <Explorer></Explorer> -->
        <!-- <HistoryPanel v-if="cursor.note?.hist" :hist="cursor.note.hist"></HistoryPanel> -->
        <!-- <ContextTreePanel :ctx="cursor.context"></ContextTreePanel> -->

        <!-- <TestEditor :note="note"></TestEditor> -->
        <MainHeader></MainHeader>
        <div class="main-area">
            <!-- <Explorer></Explorer> -->
            <!-- <ActivityBar></ActivityBar> -->
            <Explorer2></Explorer2>
            <div class="center-cont" ref="center-cont">
                <Toolbar v-if="cursor.part && fs.activeFile?.data instanceof Note" :c="cursor"></Toolbar>
                <div v-else></div>
                <div class="editor-cont">
                    <!-- <div class="layout-horz">
                        <TestEditor v-for="(n,i) in gs.openFiles" :note="n" :color="colorList[i] ?? 'red'" :key="n.noteId"></TestEditor>
                    </div> -->
                    
                    <div v-if="!gs.ws" class="no-ws-cont">
                        <div>
                            <div>
                                <h1 style="margin:0px">No Workspace is Loaded</h1>
                                <div v-if="!supportsLocalWorkspaces">
                                    <p>Your browser doesn't support Local Workspaces.</p>
                                    <!-- <p v-if="!ns.loggedIn">Login to create a Remote Workspace</p>
                                    <ol v-if="!ns.connected">
                                        <li>Download <a href="https://github.com/turbonobsin/UMM-server/archive/refs/heads/main.zip">UMM Server</a></li>
                                        <li>Extract</li>
                                        <li>Run setup file</li>
                                    </ol> -->
                                </div>
                            </div>
                            <!-- <button class="choice-cont">
                                <Icon icon="folder_open"></Icon>
                                <div>Add Local Workspace</div>
                            </button> -->
                            <div v-if="!supportsLocalWorkspaces">
                                <IconButton v-if="!ns.loggedIn" class="choice-cont" icon="checkbook" @click="openSignupMenu">Sign Up</IconButton>
                                <IconButton v-else class="choice-cont" icon="satellite_alt" @click="openAddRemoteWorkspaceMenu">Add Remote Workspace</IconButton>
                            </div>
                            <IconButton v-else class="choice-cont" icon="folder_open" @click="addLocal">Add Local Workspace</IconButton>
                        </div>
                    </div>
                    <FileLayoutManager v-else :file="fs.activeFile"></FileLayoutManager>
                </div>
            </div>
            <ActivityBar></ActivityBar>
            <!-- <HistoryPanel v-if="cursor.note?.hist" :hist="cursor.note.hist"></HistoryPanel>
            <div v-else>No panel</div> -->
        </div>
    </div>
</template>

<style scoped>

.no-ws-cont{
    display:grid;
    place-items:center;
    height:100%;
}
.no-ws-cont > *{
    width:600px;
    height:500px;
    display:grid;
    grid-template-columns:1fr 1fr;
    gap:10px;
}
.choice-cont{
    display:grid;
    grid-template-columns:auto 1fr;
    gap:10px;
    padding:15px 20px;
    height:max-content;
    width:max-content;
}
.choice-cont .icon{
    font-size:20px;
}

/*  */

header{
    grid-row:1;
    grid-column:1 / -1;
}

.explorer{
    /* grid-row:2; */
    /* grid-column:1; */

    /* make sure it can shrink -- not sure if this is needed */
    /* min-height:0; */
}
.editor-cont{
    /* grid-row:2; */
    /* grid-column:2; */

    /* overflow:scroll; */
    /* overflow-x:hidden; */
    /* overflow:hidden; */
    /* min-height:0; */
}
.hist-cont{
    /* grid-row:2; */
    /* grid-column:3; */
}

.home{
    display:grid;
    /* grid-template-columns:repeat(3,auto); */
    /* grid-auto-columns:auto; */
    /* grid-auto-rows:max-content; */
    grid-template-rows:auto 1fr;
    height:100vh;
}
.header-grid{
    grid-template-columns:repeat(3,auto);
}
.main-area{
    display:grid;
    /* grid-template-columns:auto 1fr auto; */
    /* grid-template-columns:auto auto 1fr; */
    grid-template-columns:auto 1fr auto;
    grid-template-rows:auto;

    /* maybe stuff for scrolling fixes -- either one of these fixes it */
    overflow:hidden;
    min-height:0;
    
    /* height:100%; */
    /* grid-row:2; */
    /* grid-column:1 / -1; */
}
.main-area > *:not(:last-child){
    border-right:solid 1px var(--color-border);
}

/*  */

.editor-cont{
    /* margin:0px 200px; */
    /* margin:0px auto; */
    width:100%;
    /* margin-left:260px; */
    overflow:auto;
}

.center-cont{
    display:grid;
    grid-template-rows:auto 1fr;
    overflow:hidden;
    width:100%;
}

.layout-horz{
    display:grid;
    /* grid-template-columns:auto auto; */
    gap:10px;

    /* vvv - these are important for scrolling to work! */
    overflow:hidden;
    height:100%;
}

</style>
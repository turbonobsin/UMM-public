<script setup lang="ts">
import { onMounted, shallowReactive, shallowRef, watchEffect } from 'vue';
import SidePanelBase from './SidePanelBase.vue';
import { activeScratchPadFile, InMemoryWorkspace, openedScratchPadFiles, saveFile, scratchPadWorkspaces } from '@/file_system';
import IconButton from '@/components/util/IconButton.vue';
import FileLayoutManager from '@/components/files_layouts/FileLayoutManager.vue';
import { addFile, Block, cursor, initScratchPadWorkspace, Note, openNoteFileFromPath, removeFromList, wait } from '@/util';
import type { OpenedFile } from '@/files/opened_files';

onMounted(async ()=>{
    // if(scratchPadWorkspaces.length == 0) initWS();
});

// watchEffect(async ()=>{
//     openedFiles.splice(openedFiles.length);

//     for(const ws of workspaces){
//         const f = await ws.openFile("scratch_pad.umm",true);
//         if(!f) continue;
        
//         const f2 = await openNoteFileFromPath("scratch_pad.umm",ws);
//         if(!f2) continue;

//         openedFiles.push(f2);
//     }
// });

async function add(){
    // let blocks = cursor.getBlocksInSelection();
    // if(!blocks) return;
    // if(blocks.length == 0) return;
    // blocks = [...new Set(blocks)];

    // 
    
    const f2 = await initScratchPadWorkspace();
    if(!f2) return;
    // openedScratchPadFiles.push(f2);

    // const ws = f2.ws;

    const note = f2.data;

    // if(note.noteId == blocks[0].note?.noteId) return; // can't do to same note -- infinite loop
    
    await note.clear(false);

    // 

    // for(const b of blocks){
    //     const b2 = await b.clone(note,true);
    //     if(!b2){
    //         console.warn("failed to clone block into scratch pad tmp workspace");
    //         continue;
    //     }
    //     note.addChild(b2);
    // }
}

function remove(f:OpenedFile<Note>){
    removeFromList(openedScratchPadFiles,f);
    removeFromList(scratchPadWorkspaces,f.ws);
    if(f == activeScratchPadFile.value) activeScratchPadFile.value = undefined;
}
function setActive(f:OpenedFile<Note>){
    activeScratchPadFile.value = f;
}
async function insert(f:OpenedFile<Note>){
    const note = f.data;
    let curB = cursor.getCurBlock() as Block<any>|undefined;
    const toNote = cursor.note;
    if(!toNote || !curB) return;

    if(note.noteId == toNote.noteId) return; // can't do to same note -- infinite loop

    for(const b of note.lines){
        const b2 = await b.clone(curB.parent,true);
        if(!b2){
            console.warn("failed to clone block into scratch pad tmp workspace");
            continue;
        }
        curB.addAfterThis(b2);
        curB = b2;
    }

    await wait(0);
    cursor.moveToCursor();
}

</script>

<template>
    <SidePanelBase>
        <template #title>
            Scratch Pad
        </template>
        <template #default>
            <div>
                <!-- <IconButton icon="add" @mousedown.left="initWS">Add</IconButton> -->
                <IconButton icon="add" @mousedown.left="add">Add Empty Item</IconButton>
            </div>
            <div class="list">
                <!-- <p>{{ openedScratchPadFiles.length }}</p> -->
                <div v-for="f in openedScratchPadFiles" class="scratch-pad-item-cont" :data-active="activeScratchPadFile?.ws.id == f.ws.id">
                    <!-- ws: {{ ws.id }} -->
                    <div class="ops">
                        <IconButton icon="close" @click="remove(f)"></IconButton>
                        <IconButton icon="arrow_selector_tool" @mousedown.left="setActive(f)"></IconButton>
                        <IconButton icon="arrow_insert" @mousedown.left="insert(f)">Insert</IconButton>
                    </div>
                    <div class="scratch-pad-item" @mouseup="setActive(f)">
                        <FileLayoutManager :file="f"></FileLayoutManager>
                    </div>
                </div>
            </div>
        </template>
    </SidePanelBase>
</template>

<style scoped>

.scratch-pad-item-cont{
    margin:10px;
}
.scratch-pad-item-cont[data-active="true"] .scratch-pad-item{
    outline-color:var(--color-accent);
    outline-width:2px;
}
.scratch-pad-item-cont > .ops{
    display:flex;
    align-items:center;
    gap:5px;
    margin-bottom:5px;
}
.scratch-pad-item{
    max-height:200px;
    overflow:auto;
    outline:solid 1px var(--color-border);
    border-radius:var(--radius);
}

.scratch-pad-item :deep(br){
    display:none;
}
.scratch-pad-item :deep(.test-editor){
    min-height:0px;
}

</style>
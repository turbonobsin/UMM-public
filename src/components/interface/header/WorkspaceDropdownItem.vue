<script setup lang="ts">
import type { DD_WorkspaceItem, DropdownItem } from '@/components/composables/dropdown';
import IconButton from '@/components/util/IconButton.vue';
import { FolderManager } from '@/db';
import { LocalWorkspace, RemoteWorkspace, type Workspace } from '@/file_system';
import { useFileStore } from '@/stores/files';
import { useGlobalStore } from '@/stores/global';
import { getUsername } from '@/stores/network';
import { cursor, zws } from '@/util';
import { computed, onMounted } from 'vue';

const gs = useGlobalStore();
const fs = useFileStore();

const props = defineProps<{
    item:DropdownItem<DD_WorkspaceItem>;
}>();

const emit = defineEmits<{
    updateRecentFolders:[]
}>();

const recentFolder = computed(()=>{
    if(props.item.custom?.ws instanceof LocalWorkspace){
        return props.item.custom.ws.recentFolder;
    }
});

const date = computed(()=>{
    const ws = props.item.custom?.ws;
    if(ws instanceof LocalWorkspace){
        let time = ws.recentFolder?.openedDate;
        if(time != undefined) return {
            d:new Date(time),
            type:"local"
        };
    }
    else if(ws instanceof RemoteWorkspace){
        return {
            d:undefined,
            // d:ws.meta ? new Date(ws.meta.lastOpened):undefined,
            type:"remote"
        };
    }
});
const dateStr = computed(()=>{
    const d = date.value;
    let tag = `${d?.type == "remote" ? " (Remote)" : ""}`;
    if(d?.type == "remote"){
        const ws = props.item.custom?.ws as RemoteWorkspace;
        if(ws && ws.meta){
            if(ws.meta.owner != getUsername()) tag += " -- "+ws.meta.owner;
        }
    }
    if(d){
        if(d.d) return new Date(d.d).toLocaleString([],{dateStyle:'short',timeStyle:'short'}) + tag;
        else return tag;
    }
    else{
        return tag;
    }
});

async function removeFolder(id:string){
    let wsId = gs.ws?.id;
    if(fs.openedFiles.some(v=>v.ws.id == wsId && !v.saved)){
        if(!confirm("You have opened files in this workspace that aren't saved.\nDo you still want to close it?")) return;
    }
    
    let res = await FolderManager.removeFolder(id);
    if(res){
        if(gs.ws instanceof LocalWorkspace){
            if(gs.ws.recentFolder?.id == id){
                await gs.ws.close();
                gs.ws = undefined;

                console.log("------------CLOSE",wsId,fs.openedFiles.map(v=>v.ws.id));

                if(wsId != undefined) fs.openedFiles = fs.openedFiles.filter(v=>v.ws.id != wsId);
            }
        }
    }
    cursor.updateExplorerFiles();
    emit("updateRecentFolders");

    props.item.onevt?.("update-list");
}

</script>

<template>
    <slot name="icon"></slot>
    <div v-if="item.custom" class="cont">
        <slot name="label"></slot>
        <div v-show="dateStr != ''" class="small italic-note">{{ dateStr }}</div>
    </div>
    <IconButton class="b-remove" v-if="recentFolder" icon="remove" @mousedown.stop @click.stop="removeFolder(recentFolder.id)"></IconButton>
</template>

<style scoped>

.cont{
    margin-left:5px;
    min-height:34px;
    display:flex;
    justify-content:center;
    flex-direction:column;
}

.small{
    font-size:11px;
    margin:0px 5px;
    margin-top:5px;
}

:deep(.item-label){
    font-size:13px;
    /* font-weight:bold; */
}

.b-remove{
    margin-left:auto;
}

</style>
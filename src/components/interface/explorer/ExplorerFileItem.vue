<script setup lang="ts">
import Icon from '@/components/Icon.vue';
import { getIconData } from '@/file_icon_reg';
import { joinPath, type DirObj } from '@/file_system';
import { useFileStore } from '@/stores/files';
import { cursor, openMediaFileFromPath, openNoteFileFromPath } from '@/util';
import FileItemIcon from './FileItemIcon.vue';
import { useGlobalStore } from '@/stores/global';
import { computed } from 'vue';
import type { DropdownItem } from '@/components/composables/dropdown';
import { useNetworkStore } from '@/stores/network';

const fs = useFileStore();
const gs = useGlobalStore();

const props = defineProps<{
    item:DirObj;
    fullPath:string;
}>();

async function open(){
    if(iconData.value.type == "note") await openNoteFileFromPath(props.fullPath);
    else{
        await openMediaFileFromPath(props.fullPath);
    }
}

const iconData = computed(()=>{
    return getIconData(props.item.name);
});

function openDD(){
    if(gs.dropdowns.size){
        gs.closeDropdowns();
        return;
    }

    let list:DropdownItem<any>[] = [
        {
            label:"Delete",
            icon:"delete",
            onclick:async (item)=>{
                if(!gs.ws) return;
                console.log("delete item",props.fullPath);
                let res = gs.ws.deleteItem(props.fullPath);
                console.log("RES",res);
                cursor.updateExplorerFiles();
            }
        }
    ];

    if(props.item.type == "file"){
        list.unshift({
            label:"Download",
            icon:"download",
            onclick:async (item, ctx)=>{
                if(!gs.ws) return;

                const ns = useNetworkStore();
                if(gs.ws.isRemote() && !ns.online) return alert("For now, can only download when online in a Remote Workspace");
                
                const url = await gs.ws.createFileURL(props.fullPath);
                if(!url) return alert("Failed to read file");

                const a = document.createElement("a");
                a.href = url;
                a.download = props.item.name;
                document.body.appendChild(a);

                a.click();

                a.remove();
                await gs.ws.revokeFileURL(url);
            }
        },
        {
            type:"hr"
        });
    }
    
    gs.dropdowns.add({
        list,
        x:gs.mx,
        y:gs.my
    });
}

</script>

<template>
    <div :class="['item','fitem','folder-item',{active:fs.explorerRightPath == fullPath}]" v-if="item.type == 'folder'" @mousedown.left="fs.gotoFolder(fullPath)" @contextmenu.prevent @mousedown.right="openDD">
        <Icon icon="folder" :fill="true"></Icon>
        <span class="fitem-label">{{ item.name }}</span>
    </div>
    <div :class="['item fitem','file-item',{active:fs.activeFile?.path == fullPath}]" v-else @mousedown.left="open" @contextmenu.prevent @mousedown.right="openDD">
        <FileItemIcon class="fitem-icon" :data="iconData"></FileItemIcon>
        <span class="fitem-label">{{ item.name }}</span>
    </div>
</template>

<style scoped>

.fitem-label{
    /* opacity:0.7; */
    /* opacity:0.5; */
    font-size:14px;
    color:var(--color-text-soft);
}

.icon,
.fitem-icon{
    font-size:18px;
    margin-left:-2.5px !important;
}

.item{
    padding:4px 8px;
    font-size:15px;
    border-radius:var(--radius);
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

/*  */

.item{
    padding:8px 10px;
    margin:5px;
}

.fitem-label{
    display:inline-block;
    white-space:nowrap;
    max-width:calc(var(--w) - 37px);
    text-overflow:ellipsis;
    overflow:hidden;
}

</style>
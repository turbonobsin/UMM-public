<script setup lang="ts">
import type { DD_WorkspaceItem, DropdownCont, DropdownItem } from '@/components/composables/dropdown';
import Dropdown from '@/components/Dropdown.vue';
import Icon from '@/components/Icon.vue';
import IconPlate from '@/components/util/IconPlate.vue';
import { FolderManager, type RecentFolder } from '@/db';
import { useGlobalStore } from '@/stores/global';
import { wait } from '@/util';
import { computed, markRaw, ref, toRaw, triggerRef, watchEffect } from 'vue';
import WorkspaceDropdownItem from './WorkspaceDropdownItem.vue';
import { LocalWorkspace, RemoteWorkspace, Workspace } from '@/file_system';
import { createRemoteWorkspace, getRemoteWorkspaces, getUsername, httpReq, openAddRemoteWorkspaceMenu, useNetworkStore } from '@/stores/network';
import type { Menu } from '@/components/composables/menu';

const gs = useGlobalStore();
const ns = useNetworkStore();

const recentWorkspaces = ref<Workspace[]>();
const loading = ref(false);

async function openFolder(w:LocalWorkspace){
    // if(w){
    //     if(w instanceof LocalWorkspace){
    //         if(await w.handle?.isSameEntry(w.handle)){
    //             console.warn("can't open the same");
    //             return;
    //         }
    //     }
    // }
    if(await w.open()){
        gs.ws = w;
    }

    return w;

    // vvv - tmp: just to refresh the preview for now
    // await getRecentFolders();
}

async function openWorkspace(w:Workspace){
    console.log("open workspace",w);
    if(w instanceof LocalWorkspace){
        return await openFolder(w);
    }
    else{
        if(await w.open()){
            gs.ws = w;
            return w;
        }
    }
}

const listNeedsUpdate = ref(false);

const finalList = ref<DropdownItem<any>[]>([]);

watchEffect(()=>{
    updateList();
});

function updateList(){
    const needsUpdate = listNeedsUpdate.value;
    if(needsUpdate) listNeedsUpdate.value = false;
    
    let ar:DropdownItem<any>[] = [];
    
    if(recentWorkspaces.value) ar.push(...recentWorkspaces.value.map(v=>{
        return {
            label:v.getName() ?? "(No name)",
            icon:"dual_screen",
            iconFilled:true,
            // iconPlate:{
            //     // bg:"limegreen",
            //     bg:"darkslategray",
            //     autoColor:true,
            //     fill:true
            // },
            comp:markRaw(WorkspaceDropdownItem),
            custom:{
                ws:v
            },
            onclick:(item,ctx)=>{
                if(item.custom) openWorkspace(item.custom.ws);
            },
            onevt:(evt)=>{
                console.log("got evt",evt);
                // listNeedsUpdate.value = true;
                // setTimeout(()=>{
                //     updateList();
                // },500);
                update2();
            }
        } satisfies DropdownItem<DD_WorkspaceItem>;
    }));

    if(loading.value) ar.push({
        label:"Loading",
        type:"loading"
    });

    if(!ar.length) ar.push({
        label:"No projects",
        classes:["italic-note"],
        noPointerEvents:true
    });

    ar.push({label:"",type:"hr"},{
        label:"",
        type:"multi",
        multiItems:[
            {
                label:"Add Local",
                icon:"folder_open",
                onclick:()=>{
                    LocalWorkspace.openPrompt();
                }
                // icon:"add",
                // classes:["shade"]
            },
            {
                label:"",
                type:"vr"
            },
            {
                label:"Add Remote",
                icon:"satellite_alt",
                onclick:async (item,ctx)=>{
                    
                    let res = openAddRemoteWorkspaceMenu();
                    if(!res) ctx.closeAfter = false;
                    
                    // let res = await httpReq("GET","file/user/ws/test.txt",{
                    //     retType:"blob"
                    // });
                    // let res2 = await httpReq("GET","test",{
                    //     retType:"text"
                    // });
                    // console.log(res?.data,res?.text);
                },
                iconPlate:()=>{
                    return {
                        bg:ns.online ? "green" : "red",
                        autoBg:true,
                        color:"#fff",
                        autoColor:true,
                    };
                }
                // sub:{
                //     list:[
                //         {
                //             label:"Test 1"
                //         }
                //     ]
                // }
                // icon:"add",
                // classes:["shade"]
            }
        ]
    });
    
    finalList.value.splice(0,finalList.value.length,...ar);
    // return ar;
};
(window as any).updateList = updateList;
(window as any).finalList = ()=>finalList.value;
(window as any).update2 = update2;

const dd = ref<DropdownCont>({
    list:()=>finalList.value, // <-- stays reactive which is crazyyyy and auto updates the dropdown when the list changes
    onclose:()=>{
        opened.value = false;
        loading.value = false;
    },
    // minWidth:"300px"
});

const opened = ref(false);

const name = computed(()=>{
    if(gs.ws){
        return gs.ws.getName();
    }
    else return "[No Workspace]";
});

async function update2(){
    let done = false;
    let to = setTimeout(()=>{
        if(!done) loading.value = true;
    },50);

    const workspaces:Workspace[] = [];

    // await wait(1500); // DEBUG
    // await wait(50);

    let proms:Promise<any>[] = [];

    proms.push(FolderManager.getRecentFolders().then(async v=>{        
        for(const f of v){
            if(!f.handle){
                console.warn("skip: no handle",f);
                continue;
            }
            let w = await LocalWorkspace.openFromHandle(f.handle,true);
            if(!w){
                console.warn("skip: couldn't make LOCAL workspace",f);
                continue;
            }
            w.recentFolder = f;
            workspaces.push(w);
        }
    }));
    if(ns.connected) proms.push(getRemoteWorkspaces().then(async (res)=>{
        if(!res || !res.ok || !res.data) return;

        console.log("RES",res.data);
        for(const meta of res.data.workspaces){
            let w = await RemoteWorkspace.openByMeta(meta,{dontOpenYet:true});
            if(!w){
                console.warn("skip: couldn't make REMOTE workspace",meta.owner,meta.wid,meta);
                continue;
            }
            workspaces.push(w);
        }
    }));
    await Promise.all(proms);

    clearTimeout(to);
    done = true;
    recentWorkspaces.value = workspaces;
    loading.value = false;
}

function open(e:MouseEvent){
    let el = e.currentTarget as HTMLButtonElement;
    let r = el.getBoundingClientRect();
    
    dd.value.x = r.left;
    dd.value.y = r.bottom + 5;

    if(gs.dropdowns.has(dd.value)){
        gs.dropdowns.delete(dd.value);
        opened.value = false;
        loading.value = false;
    }
    else{
        gs.dropdowns.add(dd.value);
        opened.value = true;
        loading.value = false;

        update2();
    }
}

</script>

<template>
    <button :class="['workspace-switcher',{hold:opened}]" @mousedown.left="open">
        <IconPlate icon="dual_screen" :data="{fill:true}"></IconPlate>
        <!-- <IconPlate icon="" :data="{}"></IconPlate> -->
        <h1 class="workspace-name">{{ name }}</h1>
        <Icon icon="expand_all"></Icon>
    </button>
</template>

<style scoped>

/*  */


.icon-plate{
    margin-right:-2px;
}
:deep(.icon-plate-icon){
    font-size:1.25em;
}

.workspace-name{
    font-size:14px;
    margin:0px;
    min-width:100px;
    text-align:left;
}

.workspace-switcher{
    display:grid;
    grid-template-columns:auto auto auto;
    align-items:center;
    gap:10px;
    background-color:transparent;
    color:var(--color-text);
    padding:5px 10px;
    align-self:stretch;
    margin:5px 0px;
}

.workspace-switcher:hover,
.workspace-switcher.hold,
.workspace-switcher:active{
    /* background-color:var(--darken); */
    background-color:var(--color-bg-mute);
    color:var(--color-text);
}

</style>
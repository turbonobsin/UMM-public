<script setup lang="ts">
import type { DropdownCont } from '@/components/composables/dropdown';
import Empty from '@/components/Empty.vue';
import DropdownButton from '@/components/util/DropdownButton.vue';
import IconButton from '@/components/util/IconButton.vue';
import { useFileStore } from '@/stores/files';
import { useGlobalStore } from '@/stores/global';
import { B_Table, cursor, ev, TB_Text } from '@/util';
import { computed, markRaw, ref, toRaw, watchEffect, type Component, type ComputedRef, type Raw } from 'vue';
import SearchSidePanel from './side_panels/SearchSidePanel.vue';
import type { ActivityBarItem, ActivityBarOptions } from '@/util2';
import { RemoteWorkspace } from '@/file_system';
import ConfigureRemoteWorkspaceSidePanel from './side_panels/ConfigureRemoteWorkspaceSidePanel.vue';
import ScratchPadSidePanel from './side_panels/ScratchPadSidePanel.vue';

const fs = useFileStore();
const gs = useGlobalStore();

function equal(a:ActivityBarItem|undefined,b:ActivityBarItem|undefined){
    a = toRaw(a);
    b = toRaw(b);

    let groups = ev(options.value.groups) ?? [];

    if(!a && b == (ev(groups[0].items) ?? [])[0]) return true;

    return a == b;
}

const showTable = ref(false);
const showConfigureRemoteWorkspace = ref(false);

const options:ComputedRef<ActivityBarOptions> = computed(()=>({
    groups:[
        {
            id:"core",
            items:[
                {
                    icon:"files",
                    type:"tab",
                    id:"files"
                },
                {
                    icon:"search",
                    type:"tab",
                    id:"search",
                    comp:markRaw(SearchSidePanel)
                    // type:"popout",
                    // dd:{
                    //     list:[
                    //         {
                    //             label:"All",
                    //             icon:"search"
                    //         },
                    //         {
                    //             label:"Any"
                    //         }
                    //     ]
                    // }
                },
                {
                    icon:"switch_access_2",
                    type:"tab",
                    id:"scratch_pad",
                    comp:markRaw(ScratchPadSidePanel)
                }
            ]
        },
        {
            id:"table",
            items:[
                {
                    id:"edit_table",
                    icon:"table",
                    type:"tab",
                    comp:markRaw(Empty)
                }
            ],
            skip:()=>!showTable.value
        },
        {
            id:"remote_workspace",
            items:[
                {
                    id:"configure_remote_workspace",
                    icon:"satellite_alt",
                    type:"tab",
                    comp:markRaw(ConfigureRemoteWorkspaceSidePanel)
                }
            ],
            skip:()=>!showConfigureRemoteWorkspace.value
        },
        {
            id:"settings",
            items:[
                {
                    icon:"settings",
                    type:"tab",
                    id:"settings",
                    comp:markRaw(Empty)
                }
            ]
        },
        // {
        //     id:"testing",
        //     skip:true,
        //     items:[
        //         {
        //             icon:"resize",
        //             type:"tab",
        //             id:"",
        //             comp:markRaw(Empty)
        //         }
        //     ]
        // }
    ]
} satisfies ActivityBarOptions));

const filesItem = (ev(options.value.groups[0].items) ?? [])[0];

watchEffect(()=>{
    // console.log(cursor.part?.getBlockPath());

    showConfigureRemoteWorkspace.value = gs.ws instanceof RemoteWorkspace;

    return false; // <-- for now

    let path = cursor.part?.getBlockPath();
    // console.log("comp",path);
    if(path){
        let tarId = B_Table.prototype.getId();
        let tab = path!.reverse().find(v=>v.getId() == tarId) as B_Table|undefined;

        if(tab){
            // console.warn("SHOW");
            showTable.value = true;
            return;
        }
    }

    // console.warn("HIDEE");
    showTable.value = false;
});

/* computed(()=>{
    // let tar = gs.activeTab;
    // let item:(ActivityBarItem & {type:"tab"}) | undefined;
    // outer: for(const group of options.groups){
    //     for(const it of ev(group.items) ?? []){
    //         if(it.type == "tab" && it == tar){
    //             item = it;
    //             break outer;
    //         }
    //     }
    // }
    // return item == undefined;
    
    // 
}); */

/**

// let table = cursor.context.getRef(B_Table.prototype.getId()) as B_Table|undefined;
    let path = cursor.part?.getBlockPath();
    if(path){
        let tarId = B_Table.prototype.getId();
        let tab = path.reverse().find(v=>v.getId() == tarId) as B_Table|undefined;
        if(tab) groups.push({
            id:"table",
            items:[
                {
                    icon:"table",
                    type:"popout",
                    dd:{
                        list:[]
                    }
                }
            ]
        });
    }

 */

function toggleItem(item:ActivityBarItem|undefined){
    if(equal(gs.activeTab,item)){
        gs.selectTab(filesItem);
    }
    else gs.selectTab(item ?? filesItem);
}


</script>

<template>
    <div class="activity-bar-cont">
        <div :class="['side-panel',{open:gs.activeTab && gs.activeTab.type == 'tab' && gs.activeTab.comp}]">
            <!-- <h1>Side Panel</h1> -->
            <component :is="gs.activeTab?.type == 'tab' ? gs.activeTab?.comp ?? Empty : Empty"></component>
        </div>
        <div class="activity-bar">
            <div class="group" v-for="(group,i) in options.groups" :key="group.id" v-show="group.skip ? !ev(group.skip) : true">
                <div v-for="item in group.items" :key="ev(item.icon)">
                    <IconButton v-if="item.type == 'tab'" :icon="ev(item.icon) ?? ''" size="large" :type="equal(gs.activeTab,item) ? 'accent' : 'transparent'" :class="{btn:true,active:equal(gs.activeTab,item)}" @mousedown.left="toggleItem(item)"></IconButton>
                    <DropdownButton v-else-if="item.type == 'popout'" :dd="item.dd">
                        <template #button="{open}">
                            <IconButton :icon="ev(item.icon) ?? ''" size="large" type="transparent" :class="{btn:true}" @mousedown.left="open"></IconButton>
                        </template>
                    </DropdownButton>
                </div>
                <hr v-show="i != options.groups.length-1">
            </div>
            <!-- <IconButton icon="files" size="large"></IconButton>
            <IconButton icon="search" size="large" type="transparent"></IconButton>
            <IconButton icon="settings" size="large" type="transparent"></IconButton>
            <hr>
            <IconButton icon="apparel" size="large" type="transparent"></IconButton>
            <IconButton icon="tag" size="large" type="transparent"></IconButton>
            <IconButton icon="variables" size="large" type="transparent"></IconButton>
            <IconButton icon="function" size="large" type="transparent"></IconButton>
            <IconButton icon="automation" size="large" type="transparent"></IconButton>
            <IconButton icon="code" size="large" type="transparent"></IconButton>
            <hr>
            <IconButton icon="table" size="large" type="transparent"></IconButton>
            <IconButton icon="image" size="large" type="transparent"></IconButton>
            <IconButton icon="gallery_thumbnail" size="large" type="transparent"></IconButton>
            <hr>
            <IconButton icon="king_bed" size="large" type="transparent"></IconButton>
            <IconButton icon="castle" size="large" type="transparent"></IconButton>
            <IconButton icon="chess_pawn" size="large" type="transparent"></IconButton>
            <IconButton icon="chess_queen" size="large" type="transparent"></IconButton> -->
        </div>
    </div>
</template>

<style scoped>

hr{
    width:50%;
    border:none;
    border-bottom:solid 1px var(--color-border);
}

.activity-bar-cont{
    display:grid;
    grid-template-columns:auto auto;
    position:relative;
    overflow:hidden;
}

.side-panel{
    /* min-width:250px; */
    /* min-width:0px; */
    width:0px;
    overflow:auto;
    height:100%;
    opacity:0;
    background-color:var(--color-bg);

    border-right:solid 1px var(--color-border);
    
    /* position:absolute; */
    right:100%;
}
.side-panel.open{
    opacity:1;
    width:250px;
    /* min-width:250px; */
}

.activity-bar{
    display:flex;
    flex-direction:column;
    overflow:auto;
    /* gap:5px; */
}
.group{
    display:flex;
    flex-direction:column;
    overflow:auto;
    /* gap:5px; */
    /* padding:5px; */
    padding-top:5px;
}

/* .group:last-child hr{
    display:none;
} */


.btn{
    opacity:0.5;
    margin:5px;
    margin-top:0px;
}
.btn.hold,
.btn:hover,
.btn.active{
    opacity:1;
}

/* .activity-bar > .icon-btn{

} */

</style>
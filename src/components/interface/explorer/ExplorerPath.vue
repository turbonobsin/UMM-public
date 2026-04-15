<script setup lang="ts">
import { computed, useTemplateRef, watch, watchEffect } from 'vue';
import ExplorerPathItem from './ExplorerPathItem.vue';

const props = defineProps<{
    path:string;
}>();

const items = computed(()=>{
    let list = props.path.split("/").filter(v=>v != "");

    let list2:{
        path:string;
        pathUp:string;
        label:string;
    }[] = [
        {
            label:"Files",
            path:"",
            pathUp:""
        }
    ];

    let i = 0;
    for(const item of list){
        list2.push({
            label:item,
            path:list.slice(0,i+1).join("/"),
            pathUp:list.slice(0,i).join("/")
        });
        i++;
    }

    return list2;
});

const pathCont = useTemplateRef("path-cont");

watch(items,()=>{
    setTimeout(()=>{
        if(pathCont.value){
            pathCont.value.scrollLeft = pathCont.value.scrollWidth; // <-- just scroll to the end, this probably overshoots it but that's okay
            console.log("update",pathCont.value.scrollWidth);
        }
    });
});

</script>

<template>
    <div class="explorer-path" ref="path-cont">
        <div v-for="(item,i) in items" class="sub">
            <div v-show="i != 0">/</div>
            <ExplorerPathItem :="item"></ExplorerPathItem>
        </div>
    </div>
</template>

<style scoped>

.sub{
    display:grid;
    gap:5px;
    align-items:center;
    grid-template-columns:auto 1fr;
}

.explorer-path{
    display:flex;
    align-items:center;
    gap:5px;
    overflow:auto;
    overflow-y:hidden;
    min-height:25px;
    margin:5px;
    font-size:12px;
}

.explorer-path::-webkit-scrollbar{
    background-color:red;
    height:0px;
}

</style>
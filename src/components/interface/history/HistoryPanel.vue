<script setup lang="ts">
import type { Hist } from '@/history';


const props = defineProps<{
    hist:Hist
}>();

</script>

<template>
    <div class="hist-cont">
        <div :class="['item',{active:i == hist.spot,future:i > hist.spot}]" v-for="(item,i) in hist.actions">
            <!-- <div>{{ item.getId() }}</div>
            <div>({{ item.ops.length }})</div> -->
            <div>{{ item.id }}</div>
            <div>{{ item.changes.length }}</div>
        </div>
    </div>
</template>

<style scoped>

.hist-cont{
    /* position:fixed; */
    z-index:20;
    right:10px;
    top:55px;
    width:250px;
    /* height:800px; */
    height:100%;
    background-color:var(--bg);
    border:solid 1px var(--border-card);
    /* background-color:red; */

    overflow:auto;
    overflow-x:hidden;

    position:sticky;
    top:0px;
}

.item.active{
    /* background-color:var(--sel-card-bg); */
    /* background-color:var(--bg-card); */
    color:var(--text);
    position:relative;
}
.item.active::after{
    content:"";
    position:absolute;
    bottom:-4px;
    inset:0px;
    /* border-bottom:solid 3px rgb(from var(--sel-card-bg) r g b); */
    border-bottom:solid 2px currentColor;
    opacity:0.5;
}
.item.future{
    opacity:0.5;
}

</style>
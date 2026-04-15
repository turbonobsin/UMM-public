<script setup lang="ts">
import IconButton from '@/components/util/IconButton.vue';
import { useGlobalStore } from '@/stores/global';

const gs = useGlobalStore();

function close(){
    gs.activeTab = undefined;
}

</script>

<template>
    <div class="side-panel-base">
        <header>
            <h1><slot name="title"></slot></h1>
            <IconButton icon="close" type="transparent" @mousedown.left="close"></IconButton>
        </header>
        <div class="side-panel-body">
            <slot></slot>
        </div>
    </div>
</template>

<style scoped>

header{
    display:grid;
    grid-template-columns:1fr auto;
    align-items:center;
    padding:5px;
    border-bottom:solid 1px var(--color-border);
}

.side-panel-base{
    display:grid;
    grid-template-rows:auto 1fr;
    /* overflow:auto; */
    /* overflow-x:hidden; */
    height:100%;
}

h1{
    font-size:16px;
    margin:0px;
}

.side-panel-body{
    overflow-y:auto;
    overflow-x:hidden;
    padding:5px;
    height:100%;
}

:deep(hr){
    width:100%;
    border:none;
    border-bottom:solid 1px var(--color-border);
}

</style>
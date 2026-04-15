<script setup lang="ts">
import { useGlobalStore } from '@/stores/global';
import { Note } from '@/util';

const gs = useGlobalStore();

async function addFile(){
    let n = new Note();
    n.ws = gs.ws;
    // n.path = "";
    gs.openFiles.unshift(n);
    await n.clear();
}

</script>

<template>
    <header class="header flx">
        <div class="flx gap2">
            <img src="../assets/logo.svg" alt="logo" class="logo">
        </div>
        <div>
            <button @click="addFile">New File</button>
        </div>
    </header>
</template>

<style scoped>

.header{
    background-color:var(--bg-header);
    height:52px;
    padding:10px 40px;
}
.logo{
    height:24px;
    margin-right:2em;
}

</style>
<script setup lang="ts">
import type { Ref } from 'vue';


const model = defineModel<boolean>();

function flip(){
    model.value = !model.value;
}

</script>

<template>
    <div class="checkbox-toggle" @mousedown.left="flip">
        <div class="thumb"></div>
        <input type="checkbox" class="inp" v-model="model">
    </div>
</template>

<style scoped>

.inp{
    position:absolute;
    /* z-index:1;
    width:100%;
    height:100%;
    top:0px;
    left:0px; */
    display:none;
}

.checkbox-toggle{
    background-color:var(--color-bg-mute);
    border-radius:4em;
    width:3em;
    padding:5px;
    position:relative;
    display:flex;
    align-items:center;
}

.thumb{
    width:1em;
    height:1em;
    background-color:var(--color-text);
    border-radius:50%;
    flex-shrink:0;

    margin-left:0%;
    translate:0% 0px;

    transition:all 0.1s;
}

.checkbox-toggle:has(.inp:checked){
    background-color:var(--color-accent);
}
.checkbox-toggle:has(.inp:checked) .thumb{
    background-color:var(--color-accent-contrast);

    margin-left:100%;
    translate:-100% 0px;
}

</style>
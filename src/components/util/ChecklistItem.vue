<script setup lang="ts">
import { type Block } from '@/util';
import { watch } from 'vue';
import Checkbox from './Checkbox.vue';

const props = defineProps<{
    bRef:Block<any>;
}>();

function onInput(e:Event){
    let checked = (e.target as HTMLInputElement).checked;
    props.bRef.indentData.check = checked;
    props.bRef.addModifyChangeSync();
}

watch(()=>props.bRef.indentData.check,(v)=>{
    props.bRef.addModifyChangeSync();
});

</script>

<template>
    <div class="checklist-item" :data-checked="bRef.indentData.check">
        <!-- <IconButton icon="check"></IconButton> -->
        <!-- <input type="checkbox" name="checkbox" @input="onInput"> -->
        <!-- <input type="checkbox" name="checkbox" v-model="bRef.indentData.check"> -->
        <Checkbox name="checkbox" v-model="bRef.indentData.check"></Checkbox>
        <slot></slot>
    </div>
</template>

<style scoped>

.checklist-item{
    display:grid;
    grid-template-columns:auto 1fr;
    align-items:center;
    gap:10px;
    margin-left:-16px;
}
.checklist-item[data-checked="true"]{
    text-decoration:line-through;
    opacity:0.5;
}

</style>
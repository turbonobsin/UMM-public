<script setup lang="ts">
import { B_Checklist } from '@/util';
import BlockBase from '../BlockBase.vue';
import IconButton from '../util/IconButton.vue';

const props = defineProps<{
    b:B_Checklist
}>();

function toggleChecked(bid:number){
    let b = props.b;
    b.data.checkMap[bid] = !b.data.checkMap[bid];
}

</script>

<template>
    <BlockBase :b>
        <div v-for="(c,i) in b.list" class="line">
            <IconButton icon="check"></IconButton>
            <div>
                <component :is="c.comp" :b="c" :key="c.bid"></component>
            </div>
        </div>
    </BlockBase>
</template>

<style scoped>

.line{
    display:grid;
    grid-template-columns:auto 1fr;
    gap:10px;
}

.block-toggle{
    position:relative;
    padding-left:42px;
}

.icon-btn{
    translate:-10px 0px;
    font-size:2em;

    width:auto;
    height:auto;
    aspect-ratio:1;
    padding:7px;
}

.cont{
    display:flex;
    align-items:center;
    /* margin-left:-1em; */
    margin-left:-30px;
}
    
</style>
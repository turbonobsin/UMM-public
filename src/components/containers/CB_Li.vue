<script setup lang="ts">
import { B_Li } from '@/util';
import BlockBase from '../BlockBase.vue';
import IconButton from '../util/IconButton.vue';

const props = defineProps<{
    b:B_Li
}>();

// function toggleChecked(bid:number){
//     let b = props.b;
//     b.data.checkMap[bid] = !b.data.checkMap[bid];
// }

</script>

<template>
    <BlockBase :b>
        <li class="li">
            <component v-for="c of b.list" :is="c.comp" :b="c" :key="c.bid"></component>
        </li>
    </BlockBase>
</template>

<style scoped>


    
</style>
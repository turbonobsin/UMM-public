<script setup lang="ts">
import BlockBase from '@/components/BlockBase.vue';
import type { B_Header } from '@/util';
import { computed } from 'vue';

const props = defineProps<{
    b:B_Header
}>();

const level = computed(()=>{
    let l = props.b.data.level;
    if(l < 1) l = 1;
    if(l > 6) l = 6;
    return l;
});

</script>

<template>
    <BlockBase :b>
        <component :is="`h${level}`" @contextmenu.prevent="">
            <component v-for="part in props.b.parts" :is="part.comp" :b="part" :key="part.bid"></component>
        </component>
    </BlockBase>
</template>

<style scoped>


</style>
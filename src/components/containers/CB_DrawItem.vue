<script setup lang="ts">
import { B_DrawItem } from '@/util';
import BlockBase from '../BlockBase.vue';

const props = defineProps<{
    b:B_DrawItem
}>();

</script>

<template>
    <BlockBase :b>
        <div class="rect"></div>
    </BlockBase>
</template>

<style scoped>

.rect{
    width:50px;
    height:50px;
    background-color:red;
    position:fixed;
    left:50vw;
    top:50vh;
}
    
</style>
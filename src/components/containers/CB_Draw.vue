<script setup lang="ts">
import { B_Draw } from '@/util';
import BlockBase from '../BlockBase.vue';

const props = defineProps<{
    b:B_Draw
}>();

</script>

<template>
    <BlockBase :b>
        <div class="draw-cont">
            <h1>Draw Cont</h1>
            <div class="draw-items">
                <div v-for="item in b.list">
                    <component :is="item.comp"></component>
                </div>
            </div>
        </div>
    </BlockBase>
</template>

<style scoped>

.draw-cont{
    position:fixed;
    z-index:50;
    left:0px;
    top:0px;
    width:100vw;
    height:100vh;
    pointer-events:none;
}

</style>
<script setup lang="ts">
import { type SelRect } from '@/util';

const props = defineProps<{data:SelRect}>();

</script>

<template>
    <div class="sel-range" :style="{
        left:`${data.x}px`,
        top:`${data.y}px`,
        width:`${data.w}px`,
        height:`${data.h}px`
    }"></div>
</template>

<style scoped>
.sel-range{
    position:absolute;
    background-color:rgba(127,127,255,0.5);
    min-height:5px;
    left:0px;
    top:0px;
    pointer-events:none;
    z-index:1;
    /* backdrop-filter:invert(1); */
    
    border-radius:3px;
    overflow:hidden;
    

    /* background-color:rgba(127,220,255,0.5); */
    /* min-width:5px; */

    
    /* transition:all 0.05s ease-out; */
    
    /* transition-property:all; */

    /*  */

    /* transition-timing-function:cubic-bezier(0.075, 0.82, 0.165, 1);
    transition-duration:0.1s;
    transition-property:all; */
}
.sel-range.anim{
    /* transition-timing-function:cubic-bezier(0.075, 0.82, 0.165, 1);
    transition-duration:0.1s;
    transition-property:all; */
}
</style>
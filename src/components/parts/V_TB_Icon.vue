<script setup lang="ts">
// V_TB_Icon -> (Vue Component) TextBlock-Icon

import { B_Image, TB_Icon } from '@/util';
import { getCurrentInstance, markRaw, onMounted, onUnmounted, useTemplateRef } from 'vue';

const props = defineProps<{
    b:TB_Icon
}>();

// const span = useTemplateRef("span");

onMounted(()=>{
    let inst = getCurrentInstance();
    props.b.inst = markRaw(inst!);
    // props.b.span = span.value!;

    // console.log("mounted new part: ",span.value,props.b.text,props.b);

    // if(span.value){
    //     // if(props.line?.text) span.value.textContent = props.line.text;
    //     span.value.textContent = props.b.text;
    // }
    // else{
    //     console.warn("creating text part but there was no span value??",props.b.text,props.b);
    // }
});
onUnmounted(()=>{
    props.b.inst = undefined;
    // props.b.span = undefined;
});

// *****
// data-tb - data-textBlock
// data-ab - data-anyBlock
// data-b - data-block

</script>

<template>
    <span class="part part-icon" :pid="props.b.pid" :key="props.b.pid" data-tb data-ab>
        <img class="icon" src="/src/assets/logo.svg" alt="">
        <!-- <span ref="span"></span> -->
    </span>
</template>

<style scoped>

.part-icon{
    width:1em;
    height:1em;
    display:inline-flex;
    justify-content:center;
    align-items:center;
    position:relative;
    z-index:0;
}
.icon{
    width:100%;
    transition:transform 0.5s ease, box-shadow 0.5s ease;
    position:relative;
    z-index:0;
}

.part-icon:hover .icon{
    transform:scale(1.5);
}
.part-icon:hover::before{
    transform:scale(1.5);
    background:radial-gradient(circle at 50%, rgba(0,0,0,0.9) 0%, transparent 50%);
}

.part-icon::before{
    content:"";
    transition:transform 0.25s ease-out, box-shadow 0.5s ease;
    position:absolute;
    inset:-1em;
    z-index:0;
    /* border-radius:50%; */
    background:radial-gradient(circle at 50%, rgba(0,0,0,0.4) 0%, transparent 50%);
    background-size:contain;
    pointer-events:none;
}

</style>
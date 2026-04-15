<script setup lang="ts">
import { selReg, TB_Link, TB_Text } from '@/util';
import { computed, getCurrentInstance, markRaw, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { zws } from "@/util";
import { colorReg, colorRegUpdate } from '@/themes/color_registry';

const props = defineProps<{
    b:TB_Link;
}>();

defineExpose({
    getElm(){
        return span;
    }
});

const span = useTemplateRef("span");

const extraClasses = computed(()=>{
    let list:string[] = [];
    if(props.b.format.wavyUnderlineTest){
        list.push("text-underline--testing");
    }

    return list;
});

onMounted(()=>{
    let inst = getCurrentInstance();
    props.b.inst = markRaw(inst!);
    if(!span.value){
        console.warn("----- SPAN NO VALUE!");
    }

    if(span.value){
        span.value.textContent = props.b.text;
    }
    else{
        console.warn("creating text part but there was no span value??",props.b.text,props.b);
    }
});
onUnmounted(()=>{
    props.b.inst = undefined;
});

// this is old now --> uses new zero width space method
const isEmpty = computed(()=>{
    return props.b.text == "";
});

const text = computed(()=>{
    let t = props.b.text || zws;
    return t;
});

let ignoreFormatKeysList:(keyof typeof TB_Text.FORMAT)[] = [
    "color",
    "wavyUnderlineTest"
];

const formatClasses = computed(()=>{
    let styles:string[] = [];

    let f = props.b.format;
    for(const p in f){
        const k = p as keyof typeof f;
        if(ignoreFormatKeysList.includes(k)) continue;
        if(f[k]) styles.push('text-'+k);
    }

    return styles;
});

const textDecorStr = computed(()=>{
    let ar:string[] = [];

    let f = props.b.format;
    // if(f.underline) ar.push("underline");
    if(f.strikethrough) ar.push("line-through");

    ar.push("underline");

    return ar.join(" ");
});

const color = computed(()=>{
    let u = colorRegUpdate.value;
    let c = props.b.format.color;

    // c = "#2222ff";
    c = "#335";
    
    return colorReg.get(c) ?? c;
});

</script>

<template>
    <span ref="span-cont" :pid="props.b.pid" :key="props.b.pid"
        :class="[
            'part',
            'part-link',
            {
                'selected':props.b.selected,
                'text-empty':isEmpty,
            },
            formatClasses,
            extraClasses,
        ]"
        :style="[
            {
                '--col':`${color}`,
                '--decor':`${textDecorStr}`
            },
        ]"
        :sel="selReg.parts.has(props.b)">

        <!-- <span ref="span">{{ text }}</span> -->
        <a ref="span" :href="text" target="_blank" referrerpolicy="no-referrer">{{ text }}</a>
    </span>
</template>

<style scoped>

.sel-cont{
    position:relative;
    z-index:1;
}
.sel-cont.enabled{
    background-color:#1e90ffff;
}

.part{
    position:relative;
    text-decoration:var(--decor,none);
    /* color:var(--col); */
}

.part.selected{
    background-color:#1e90ffff;
}

a{
    /* background-color:rgba(from var(--col) r g b / 0.1); */
    background-color:rgba(from currentcolor r g b / 0.1);
}

</style>
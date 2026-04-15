<!-- https://registry.npmmirror.com/@lobehub/fluent-emoji-anim-2/1.0.0/files/assets/1f602.webp -->
<!-- https://registry.npmmirror.com/@lobehub/fluent-emoji-anim-3/latest/files/assets/1f970.webp -->

<script setup lang="ts">
import { B_Text, B_TextPart, BlockLineItem, measureCtx, selReg, setMeasureText, TB_Icon2, TB_Text, wait } from '@/util';
import { computed, getCurrentInstance, markRaw, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { zws } from "@/util";
import { colorReg, colorRegUpdate } from '@/themes/color_registry';

const props = defineProps<{
    b:TB_Icon2;
}>();

const span = useTemplateRef("span");
const cont = useTemplateRef("span-cont");

// const underlineStyles = computed(()=>{
    // if(props.b.format.underline) return {
        // 'color':'red'
    // };
// });
const extraClasses = computed(()=>{
    let list:string[] = [];
    if(props.b.format.wavyUnderlineTest){
        list.push("text-underline--testing");
    }

    return list;
});

watch(()=>props.b,v=>{
    // props.b.span = span.value!;
});

onMounted(()=>{
    let inst = getCurrentInstance();
    props.b.inst = markRaw(inst!);
    // props.b.span = span.value!;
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

const globalScale = computed(()=>{
    if(props.b.format.size) return props.b.format.size / 16;
    return 1;
});

const mainSpanStyles = computed(()=>{
    if(!cont.value) return {};
    let styles:Partial<CSSStyleDeclaration> = {};
    let r = span.value?.getBoundingClientRect();
    if(!r) return {};

    let s = getComputedStyle(cont.value);
    styles.scale = `${+s.width.replace("px","") / r.width} 1`;
    // styles.scale = `${1.25*16 / r.width} 1`;
        
    return styles as Record<string,any>;
});

// 

let ignoreFormatKeysList:(keyof typeof TB_Text.FORMAT)[] = [
    "color",
    "wavyUnderlineTest"
];

const textDecorStr = computed(()=>{
    let ar:string[] = [];

    let f = props.b.format;
    if(f.underline) ar.push("underline");
    if(f.strikethrough) ar.push("line-through");

    return ar.join(" ");
});

// NOTE: vvv - not sure if we should really apply these things to non text parts or not, because like for checkable lists i can't make that show up really
const formatClasses = computed(()=>{
    let styles:string[] = [];

    let f = props.b.format;
    for(const p in f){
        const k = p as keyof typeof f;
        if(ignoreFormatKeysList.includes(k)) continue;
        if(f[k]) styles.push('text-'+k);
    }
    
    // 'text-bold':props.b.format.bold,
    // 'text-italic':props.b.format.italic,
    // 'text-underline':props.b.format.underline,
    // 'text-highlight':props.b.format.highlight,

    return styles;
});

const color = computed(()=>{
    let u = colorRegUpdate.value;
    let c = props.b.format.color;
    return colorReg.get(c) ?? c;
});

</script>

<template>
    <span ref="span-cont" :pid="props.b.pid" :key="props.b.pid"
        :class="[
            'part',
            'part-'+b.getId(),
            'part-icon',
            {
                'selected':props.b.selected,
                'text-empty':isEmpty
            },
            formatClasses,
            extraClasses,
        ]"
        :style="[
            {
                // '--col':`${props.b.format.color}`,
                '--col':`${color}`,
                '--decor':`${textDecorStr}`,
                '--scale':b.format.size ? globalScale : undefined
            },
            // underlineStyles
        ]"
        :sel="selReg.parts.has(props.b)">

        <!-- <div class="part-icon"> -->
            <!-- <span ref="span">{{ props.b.text || zws }}</span> -->
            <span ref="span" class="main-span" :style="mainSpanStyles">{{ props.b.text || zws }}</span>
            <img class="icon" :src="b.data.src" alt="">
        <!-- </div> -->
    </span>
</template>

<style scoped>

.main-span{
    display:inline-block;
    z-index:1;

    /* padding-inline:50px; */
    /* width:4em; */
    /* width:100%; */
    /* transform-origin:center left; */
}

.part-icon{
    /* user-select:none; */
    
    /* width:1em; */
    /* height:1em; */
    /* display:inline-flex; */
    /* justify-content:center; */
    /* align-items:center; */
    /* position:relative; */
    z-index:0;

    /* --hover-scale:1.5; */
    --hover-scale:3;

    width:1.4em;
    /* width:1.15em; */
    /* height:1em; */
    /* width:1.25em; */
    /* width:4em; */
    /* width:10em; */
    /* height:4em; */
    /* margin-block:2rem; */

    display:inline-flex;
    justify-content:center;
    align-items:center;
    /* justify-content:start; */
    /* justify-content: end; */

    scale:var(--scale,1);
    transform-origin:bottom left; /* this is so that it scales correctly (the container) */
}
.icon{
    width:100%;
    /* width:1.25em; */
    /* width:1em; */
    /* transition:transform 0.5s ease, box-shadow 0.5s ease; */
    transition:transform 0.5s cubic-bezier(0.19, 1, 0.22, 1), box-shadow 0.5s ease;
    position:absolute;
    z-index:0;
    pointer-events:none;
    user-select:none;
}
.part-icon > *{
    /* position:absolute; */
}

.part-icon:hover{
    z-index:1;
}
.part-icon:hover .icon{
    transform:scale(var(--hover-scale));
    z-index:2;
}
.part-icon:hover::before{
    transform:scale(var(--hover-scale));
    background:radial-gradient(circle at 50%, rgba(0,0,0,0.9) 0%, transparent 50%);
}

.part-icon::before{
    /* content:""; */
    transition:transform 0.25s ease-out, box-shadow 0.5s ease;
    position:absolute;
    inset:-1em;
    z-index:0;
    /* border-radius:50%; */
    background:radial-gradient(circle at 50%, rgba(0,0,0,0.4) 0%, transparent 50%);
    background-size:contain;
    pointer-events:none;
}

/*  */

.part{
    position:relative;
    text-decoration:var(--decor,none);
    /* color:transparent !important; */
}
.part::before{
    /* content:""; */
    position:absolute;
    left:0px;
    top:0px;
    width:3px;
    height:6px;
    background-color:lightblue;
    pointer-events:none;
}

</style>
<script setup lang="ts">
import { selReg, TB_Text } from '@/util';
import { computed, getCurrentInstance, markRaw, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { zws } from "@/util";
import { colorReg, colorRegUpdate } from '@/themes/color_registry';
import { getAutoColor } from '@/themes/color_util';

const props = defineProps<{
    b:TB_Text;
    // line:BlockLineItem;
}>();

function addTest(e:MouseEvent){
    let si = 0;

    // console.log("click",props.b.inst);

    if(e.altKey){
        // props.b.text += "a";
    }

    return;

    if(document.caretPositionFromPoint){
        let pos = document.caretPositionFromPoint(e.x,e.y);
        si = pos!.offset;
        
        // note.cursor.moveTo(0,0,spanCont.value!,si,true);
    }
    else{
        requestAnimationFrame(()=>{
            let sel = getSelection();
            if(!sel || !sel.rangeCount) return;
            let r = sel.getRangeAt(0);

            // note.cursor.moveTo(0,0,spanCont.value!,r.endOffset,true);
        });
    }
    
    selReg.selectOne2(props.b);
    return;
    
    selReg.selectOne(props.b);
    
    if(e.ctrlKey && !e.shiftKey && !e.altKey){
        props.b.format.bold = !props.b.format.bold;
    }
    if(e.ctrlKey && e.shiftKey && !e.altKey){
        props.b.format.underline = !props.b.format.underline;
    }
    if(e.ctrlKey && !e.shiftKey && e.altKey){
        props.b.format.highlight = !props.b.format.highlight;
    }
    if(e.ctrlKey && e.shiftKey && e.altKey){
        props.b.format.color = props.b.format.color == "red" ? "white" : "red";
    }
}

defineExpose({
    getElm(){
        return span;
    }
});

// const inp = useTemplateRef("inp");
// const cur = useTemplateRef("cursor");
const span = useTemplateRef("span");
const spanCont = useTemplateRef("span-cont");
// let curX = ref(0);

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
    // props.b.span = span.value!; /////////
    // console.log(":: MOUNTED",props.b.bid,span.value);
    if(!span.value){
        console.warn("----- SPAN NO VALUE!");
    }

    // console.log("::::: MOUNTED",props.b.pid,props.b.span);

    // console.log("mounted new part: ",span.value,props.b.text,props.b);

    if(span.value){
        // if(props.line?.text) span.value.textContent = props.line.text;
        span.value.textContent = props.b.text;
    }
    else{
        console.warn("creating text part but there was no span value??",props.b.text,props.b);
    }
});
onUnmounted(()=>{
    props.b.inst = undefined;
    // props.b.span = undefined;
    // console.log(":: UN-mounted",props.b.bid);
});

// const parts = computed(()=>{
//     return props.b.text.split(/(\n)/);
// });

// this is old now --> uses new zero width space method
const isEmpty = computed(()=>{
    return props.b.text == "";
});

const text = computed(()=>{
    let t = props.b.text || zws;
    // if(cursor.part == props.b){
    //     // return t.substring(0,cursor.si) + "+"+cursor.inpText+"+" + t.substring(cursor.si);
    //     return t.substring(0,cursor.si) + cursor.inpText + t.substring(cursor.si);
    // }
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
    
    // 'text-bold':props.b.format.bold,
    // 'text-italic':props.b.format.italic,
    // 'text-underline':props.b.format.underline,
    // 'text-highlight':props.b.format.highlight,

    return styles;
});

const textDecorStr = computed(()=>{
    let ar:string[] = [];

    let f = props.b.format;
    if(f.underline) ar.push("underline");
    if(f.strikethrough) ar.push("line-through");

    return ar.join(" ");
});

const color = computed(()=>{
    let u = colorRegUpdate.value;

    if(props.b.format.bg){
        return getAutoColor(props.b.format.bg);
    }
    
    // console.log("updated: ",u);
    let c = props.b.format.color;
    return colorReg.get(c) ?? c;
});
const bg = computed(()=>{
    let u = colorRegUpdate.value;
    let c = props.b.format.bg;
    return c ? colorReg.get(c) : undefined;
});

</script>

<template>
    <span ref="span-cont" @mousedown="addTest" :pid="props.b.pid" :key="props.b.pid"
        :class="[
            'part',
            'part-txt',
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
                '--col-bg':`${bg ?? 'none'}`,
                '--decor':`${textDecorStr}`,
                '--size':b.format.size ? `${b.format.size}px` : undefined
            },
            // underlineStyles
        ]"
        :sel="selReg.parts.has(props.b)">

        <span ref="span">{{ text }}</span>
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
    background:var(--col-bg,none);

    font-size:var(--size);
    
    /* z-index:-1; */
    /* --c2:rgb(from var(--col) calc(255 - r) calc(255 - g) calc(255 - b)); */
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
/* .part.text-empty{ */
    /* background-color:red; */
    /* min-width:5px; */
    /* min-height:5px; */
/* } */

.part.selected{
    background-color:#1e90ffff;
}

</style>
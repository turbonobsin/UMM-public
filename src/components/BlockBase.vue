<script setup lang="ts">
import { createBlankTextBlock, cursor, IndentType, initScratchPadWorkspace, TB_Text, wait, type Block } from '@/util';
import { computed, ref, useTemplateRef, watch, watchEffect } from 'vue';
import Icon from './Icon.vue';
import { useGlobalStore } from '@/stores/global';
import ChecklistItem from './util/ChecklistItem.vue';
import { activeScratchPadFile, openedScratchPadFiles } from '@/file_system';
    
const props = defineProps<{
    b:Block<any>;
}>();

// const hover = computed(()=>{
//     // console.warn(">>> UPDATE HOVER");
//     if(!props.b.userRemovable()) return false;
//     return cursor.part?.getBlock()?.bid == props.b.bid;
// });

const hover = ref(false);

function canHover(){
    if(cursor.note?.noteId != props.b.note?.noteId) return false;
    let v = cursor.context.getVal("userRemovable");
    if(!v.v && v.by?.bid == props.b.bid) return false; // <-- maybe this is a better check?
    
    // if(!props.b.userRemovable()) return false;
    // return cursor.part?.getBlock()?.bid == props.b.bid;
    return true;
}   

function mouseEnter(){
    hover.value = canHover();
}
function mouseExit(){
    // hover.value = canHover();
    hover.value = false;
}

// const re = useTemplateRef("r");

// let tol = 50;
// const show = ref(true);

// setInterval(()=>{
//     let r = re.value?.getBoundingClientRect();
//     if(!r) return;

//     if(r.bottom < tol) show.value = false;
//     else if(r.top > innerHeight-tol) show.value = false;
//     else show.value = true;
// },500);

// watchEffect(()=>{
//     if(performance.now() < 1000) return;
//     if(props.b instanceof TB_Text){
//         console.log("block changed",(props.b as TB_Text).bold,(props.b as TB_Text).underline);
//     }
// });

function openConfigDD(e:MouseEvent){
    if(!canHover()) return;
    e.stopPropagation();
    
    const gs = useGlobalStore();
    gs.contextMenu = {
        x:gs.mx,
        y:gs.my,
        list:[
            {
                label:()=>`BID: ${props.b.bid} -- type: ${props.b.getId()}`
            },
            // {
            //     label:"Move Up",
            //     onclick:(item,ctx)=>{
            //         if(props.b.parent) props.b.moveTo(props.b.parent,props.b.parent.getChildIndex(props.b)-1);
            //     }
            // },
            {
                type:"hr"
            },
            {
                label:"Add to Scratch Pad",
                onclick:async (item, ctx)=>{
                    let f = activeScratchPadFile.value;
                    if(!f) await initScratchPadWorkspace();
                    f = activeScratchPadFile.value;
                    
                    if(!f){
                        alert("Failed to add; no active scratch pad file");
                        ctx.closeAfter = false;
                        return;
                    }

                    const n = f.data;
                    if(n.noteId == props.b.note?.noteId) return; // can't do to same note -- infinite loop

                    let blocks = [props.b];

                    for(const b of blocks){
                        const b2 = await b.clone(n,true);
                        if(!b2){
                            console.warn("failed to clone block into scratch pad tmp workspace");
                            continue;
                        }
                        n.addChild(b2);
                    }
                },
            },
            {
                type:"hr"
            },
            {
                label:"Remove",
                icon:"delete",
                onclick:(item,ctx)=>{
                    let next = props.b.getNext();
                    let prev = props.b.getPrevious();
                    cursor.dontRefillEmpties = true;
                    props.b.removeSelf();
                    cursor.dontRefillEmpties = false;

                    if(next){
                        // console.warn("------ USE NEXT");
                        next.focusFirstPart();
                    }
                    else if(prev){
                        // console.warn("------ USE PREV");
                        prev.focusFirstPart(undefined,true,true);
                    }
                    else{
                        cursor.note?.focusFirstPart();
                        // console.warn("------ USE (FAILED)");
                    }
                }
            }
        ]
    };
}

</script>

<template>
    <div :class="['block-base','block','block-'+b.getId(),{hover}]" :style="{'--indent':b.indent}" :data-bid="b.bid" data-ab data-b @contextmenu.prevent @mousedown.right="openConfigDD">
        <!-- <div class="edit-controls">
            <Icon icon="more_vert" @mousedown="openConfigDD"></Icon>
        </div> -->
        <component :b-ref="b" :is="b.indentData.type == IndentType.checklist ? ChecklistItem : b.indent > 0 ? 'li' : 'div'" :class="['i',{'t-num':b.indentData.type == IndentType.number}]" :style="{'--i':`'${b.indentData.i}. '`}">
            <slot></slot>
        </component>
    </div>
</template>

<style scoped>

/* .block-base[show="false"]{
    opacity:0;
} */

/* intermediate */
.i{
    list-style-type:disc;
}
.t-num{
    list-style-type:decimal;
}
.t-num::marker{
    content:var(--i);
    font-family:inherit;
}

.block-base{
    /* margin-left:calc(var(--indent) * 16px); */
    padding-left:calc(var(--indent) * 16px);
    opacity:1;
    padding-block:5px;
    /* position:relative; */
}

.block-base.hover .edit-controls{
    pointer-events:all;
    opacity:0.25;
}

.edit-controls{
    pointer-events:none;
    position:absolute;
    left:-18px;
    width:20px;
    /* width:100%; */
    /* height:100%; */
    height:19px;
    display:grid;
    place-items:center;
    /* opacity:0.25; */
    opacity:0;
    cursor:pointer;
}
.edit-controls:hover{
    opacity:1 !important;
    /* background-color:var(--lighten); */
}
.edit-controls .icon:hover{
    background-color:var(--lighten);
    border-radius:4px;
    padding:2px;
}


</style>
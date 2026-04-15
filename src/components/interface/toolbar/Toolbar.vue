<script setup lang="ts">
import IconButton from '@/components/util/IconButton.vue';
import ToggleIconButton from '@/components/util/ToggleIconButton.vue';
import { addAnimatedEmoji, B_Header, B_Text, Block, cursor, ev, IndentType, TB_Link, TB_Text, type Cursor2 } from '@/util';
import { computed, ref } from 'vue';
import ToolbarFormatOption from './ToolbarFormatOption.vue';
import { useGlobalStore } from '@/stores/global';
import { getHex, getInvColor } from '@/themes/color_util';
import type { DropdownCont, DropdownItem, DropdownItemContext } from '@/components/composables/dropdown';
import { colorReg } from '@/themes/color_registry';
import DropdownButton from '@/components/util/DropdownButton.vue';

const gs = useGlobalStore();

const props = defineProps<{
    c:Cursor2;
}>();

// 

function clearFormatting(){
    props.c.applyFormatting(p=>{
        if(p instanceof TB_Text){
            p.clearFormatting();
        }
    });
}

// function colorDD(elm:HTMLElement){
function colorDD(mode:"color"|"highlight"){
    // let r = elm.getBoundingClientRect();
    // elm.classList.add("hold");
    let click = (item:DropdownItem<any>, ctx:DropdownItemContext)=>{
        props.c.applyTextFormatting(p=>{
            // let c = ev(item.iconPlate)?.bg;
            let c = item.custom;
            if(c){
                if(mode == "color") p.format.color = c;
                else p.format.bg = c;
            }
        });
    };
    
    let dd:DropdownCont = {
        // x:r.x,
        // y:r.y+r.height+5,
        x:0,
        y:0,
        minWidth:"max-content",
        hitBg:true,
        list:[
            {
                type:"multi",
                multiItems:[
                    {
                        icon:"crop_square",
                        iconPlate:{
                            bg:getHex("salmon"),
                            autoColor:true,
                            autoBg:true
                        },
                        custom:getHex("salmon"),
                        onclick:click,
                    },
                    {
                        icon:"crop_square",
                        iconPlate:{
                            bg:getHex("rebeccapurple"),
                            autoColor:true,
                            autoBg:true
                        },
                        custom:getHex("rebeccapurple"),
                        onclick:click,
                    },
                    {
                        icon:"crop_square",
                        iconPlate:{
                            bg:colorReg.get(getHex("orange")),
                            autoColor:true
                        },
                        custom:getHex("orange"),
                        onclick:click,
                    }
                ]
            }
        ],
        onclose:()=>{
            // elm.classList.remove("hold");
        }
    };

    dd.list = [];

    let list2:DropdownItem<any>[] = [];

    let rows = 6; // 5
    let cols = 8; // 8 is good for oklch, 10 good for hsl

    if(mode == "highlight") rows = 3;
    
    for(let j = 0; j < rows; j++){ // 5 is nice
        let row:DropdownItem<void> = {
            type:"multi",
            multiItems:[]
        };
        list2.push(row);

        if(true){
            let c = `hsl(0deg,0%,${97.5-j/rows*95}%)`;
            let h = getHex(c);
            row.multiItems!.push({
                icon:"",
                iconOnly:true,
                iconPlate:{
                    bg:colorReg.get(h),
                    autoColor:true,
                    outline:true
                },
                custom:h,
                onclick:click
            });
        }
        
        for(let i = 0; i < cols; i++){ // 4 is nice // 8 good
            // let c = `hsl(${i/cols*360}deg,85%,${100-(j+1)/(rows-0.5)*80}%)`;
            // let c = `lch(${100-(j+1)/(rows-0.5)*80}% 100% ${i/cols*360}deg)`;
            // let c = `hsl(${i/cols*360}deg,93%,${100-(j+1)/(rows-0.5)*80}%)`;
            let c = `oklch(${100-(j+1)/(rows-0.5)*80}% 100% ${i/cols*360}deg)`;
            // let c = `oklch(${100-(j)/(rows)*100}% 100% ${i/cols*360}deg)`;

            if(mode == "highlight"){
                c = `oklch(${100-(j/rows*20)}% ${30+j/rows*30}% ${i/cols*360}deg)`;
            }
            
            let h = getHex(c);
            // let h = c;
            row.multiItems!.push({
                icon:"",
                iconOnly:true,
                iconPlate:{
                    bg:colorReg.get(h),
                    // bg:h,
                    autoColor:true,
                    outline:true
                },
                custom:h,
                onclick:click
            });
        }
    }

    // 

    dd.list.push(...list2);
    // dd.list.push({
    //     type:"multi",
    //     multiItems:[
    //         {
    //             label:"Hello  "
    //         },
    //         {
    //             type:"vr"
    //         },
    //         {
    //             type:"multi-v",
    //             multiItems:list2
    //         }
    //     ]
    // });

    // dd.list.push({
    //     type:"hr"
    // });

    return dd;
}

// function changeColor(e:MouseEvent){
//     if(gs.dropdowns.size != 0) gs.closeDropdowns();
//     else{
//         let elm = e.target as HTMLElement;
//         let dd = colorDD();
//         gs.dropdowns.add(dd);
//     }
// }

function toggleList(type:IndentType){
    if(!props.c.tmpSel.enabled){
        let b = props.c.getCurBlock();
        if(!b) return;

        if(b.indent != 0){
            b.indentBy(-b.indent);
        }
        else{
            b.indentData.type = type;
            b.indentBy(1);
        }
    }
    else{
        let edits = props.c.getEditRegions();
        if(!edits) return;
        let way = 0;

        let blocks:Set<Block<any>> = new Set();
        
        for(const e of edits.edits){
            let b = e.part.getBlock();
            if(!b){
                continue;
            }

            blocks.add(b);
        }

        for(const b of blocks){
            if(b.indent != 0 || way == 1){
                b.indentBy(-b.indent);
                if(way == 0) way = 1;
            }
            else{
                b.indentData.type = type;
                b.indentBy(1);
                if(way == 0) way = 2;
            }
        }
    }
}

const curB = computed(()=>{
    return props.c.getCurBlock();
});

let listTypes = ref<{
    icon:string;
    type:IndentType;
}[]>([
    {
        icon:"format_list_bulleted",
        type:IndentType.bullet
    },
    {
        icon:"format_list_numbered",
        type:IndentType.number
    },
    {
        icon:"checklist",
        type:IndentType.checklist
    }
]);

const currentBlockType = computed(()=>{
    let b = cursor.getCurBlock();
    if(b instanceof B_Header) return b.data.level;
    if(b instanceof B_Text) return 0;
    return 0;
});
function getBlockTypeIcon(i:number){
    if(i == 0) return "format_paragraph";
    return `format_h${i}`;
}

function blockTypeDD(){
    let list:DropdownItem<any>[] = [
        {
            label:"Paragraph",
            iconPlate:()=>{
                if(currentBlockType.value == 0) return {
                    bg:"var(--color-accent)",
                    color:"var(--color-accent-contrast)"
                }
                else return {};
            },
            icon:"format_paragraph",
            onclick:(item, ctx)=>{
                let b = cursor.getCurBlock();
                if(!b) return;

                cursor.startHA("swap-block-type");
                b.swapTextBlockTypes((par)=>{
                    return new B_Text(par);
                });
            },
        },
    ];

    for(let i = 1; i <= 6; i++){
        list.push({
            label:`Header ${i}`,
            iconPlate:()=>{
                if(currentBlockType.value == i) return {
                    bg:"var(--color-accent)",
                    color:"var(--color-accent-contrast)"
                }
                else return {};
            },
            icon:`format_h${i}`,
            onclick:(item, ctx)=>{
                let b = cursor.getCurBlock();
                if(!b) return;

                cursor.startHA("swap-block-type");
                b.swapTextBlockTypes((par)=>{
                    return new B_Header(par,i) as B_Text;
                });
            },
        });
    }
    
    let dd:DropdownCont = {
        list,
        minWidth:"max-content"
    };
    return dd;
}

function fontSizeDD(){
    let part = cursor.part instanceof TB_Text ? cursor.part : undefined;
    
    let list:DropdownItem<any>[] = [
        {
            type:"input",
            submitData:{
                placeholder:"Font size... (Default: 16)",
                v:part?.format.size ?? 16,
                inputType:"number",
                min:4,
                max:400
            },
            onsubmit(text, close) {
                let fontSize = parseInt(text);
                if(fontSize < 4) fontSize = 4;
                if(fontSize > 400) fontSize = 400;

                close();

                cursor.applyTextFormatting((p)=>{ // <-- does return promise
                    p.format.size = fontSize;
                });
            },
        },
        {
            type:"hr"
        },
        {
            label:"Reset",
            icon:"reset_wrench",
            onclick(item, ctx) {
                cursor.applyTextFormatting((p)=>{ // <-- does return promise
                    p.format.size = undefined;
                });
            },
        }
    ];

    let dd:DropdownCont = {
        list,
        minWidth:"max-content"
    };

    return dd;
}

// #a9ff0a

</script>

<template>
    <div class="toolbar" v-if="c.part">
        <div class="side left-side">
            <IconButton icon="menu" type="transparent"></IconButton>
        </div>
        <!-- <IconButton icon="format_h1" type="transparent"></IconButton>
        <IconButton icon="format_h2" type="transparent"></IconButton>
        <IconButton icon="format_h3" type="transparent"></IconButton> -->
        <DropdownButton :dd="blockTypeDD()">
            <template #button="{open}">
                <IconButton :icon="getBlockTypeIcon(currentBlockType)" @mousedown.left="open" @contextmenu.prevent type="transparent"></IconButton>
            </template>
        </DropdownButton>
        <div class="vr"></div>

        <!-- <IconButton icon="format_color_text" @mousedown.left="changeColor">
            <div class="color-sub">
                <input type="color" name="" id="">
            </div>
        </IconButton> -->
        <DropdownButton :dd="colorDD('color')">
            <template #button="{open}">
                <IconButton icon="format_color_text" @mousedown.left="open" @contextmenu.prevent type="transparent"></IconButton>
            </template>
        </DropdownButton>
        <DropdownButton :dd="colorDD('highlight')">
            <template #button="{open}">
                <IconButton icon="format_ink_highlighter" @mousedown.left="open" @contextmenu.prevent type="transparent"></IconButton>
            </template>
        </DropdownButton>
        <!-- <DropdownButton :dd="colorDD()" @open-alt="(el)=>(el.children[0] as HTMLElement)?.click()">
            <template #button="{open,openAlt}">
                <IconButton icon="format_color_text" @mousedown="openAlt" @mousedown.right="open" @contextmenu.prevent></IconButton>
            </template>
            <template #dropdown>
                <div class="color-sub">
                    <input type="color" name="" id="">
                </div>
            </template>
        </DropdownButton> -->
        <!-- <IconButton icon="format_color_text" @mousedown.left="changeColor"></IconButton> -->
        <!-- <div class="color-sub">
            <input type="color" name="" id="">
        </div> -->
        <!-- <IconButton icon="format_ink_highlighter" type="transparent"></IconButton> -->

        <ToolbarFormatOption :c type="bold" icon="format_bold"></ToolbarFormatOption>
        <ToolbarFormatOption :c type="italic" icon="format_italic"></ToolbarFormatOption>
        <ToolbarFormatOption :c type="underline" icon="format_underlined"></ToolbarFormatOption>
        <ToolbarFormatOption :c type="strikethrough" icon="format_strikethrough"></ToolbarFormatOption>

        <div class="vr"></div>
        <!-- <ToggleIconButton icon="format_size"></ToggleIconButton> -->
        <DropdownButton :dd="fontSizeDD()">
            <template #button="{open}">
                <IconButton icon="format_size" @mousedown.left="open" @contextmenu.prevent type="transparent"></IconButton>
            </template>
        </DropdownButton>

        <ToolbarFormatOption :c type="bold" icon="link" :custom-check="(p)=>(p instanceof TB_Link)" :custom-apply="(v)=>(c.makeLink())"></ToolbarFormatOption>
        
        <div class="vr"></div>

        <IconButton type="transparent" icon="format_clear" @mousedown.left="clearFormatting"></IconButton>

        <div class="vr"></div>

        <ToggleIconButton v-for="{icon,type} in listTypes" :icon :manual-control="true" :v="curB?.indent != 0 && curB?.indentData.type == type" @mousedown.left="toggleList(type)"></ToggleIconButton>
        <!-- <ToggleIconButton icon="format_list_bulleted" :manual-control="true" :v="curB?.indent != 0 && curB?.indentData.type == IndentType.bullet" @mousedown.left="toggleList(IndentType.bullet)"></ToggleIconButton> -->
        <!-- <ToggleIconButton icon="format_list_numbered"></ToggleIconButton> -->
        <!-- <ToggleIconButton icon="checklist"></ToggleIconButton> -->
        <!-- <ToggleIconButton icon="event_list"></ToggleIconButton> -->

        <div class="vr"></div>
        <IconButton icon="add_reaction" type="transparent" @mousedown.left="addAnimatedEmoji(true)"></IconButton>
        <!-- <ToggleIconButton icon="format_paint"></ToggleIconButton> -->
        <!-- <ToggleIconButton icon="format_quote"></ToggleIconButton> -->

        <div class="side right-side">
            <IconButton icon="menu" type="transparent"></IconButton>
        </div>
    </div>
</template>

<style scoped>

.side{
    opacity:0;
    pointer-events:none;
    transition:opacity 0.1s;
}
.toolbar:hover .side,
.toolbar:has(.hold) .side{
    opacity:1;
    pointer-events:all;
}
.left-side{
    margin-right:auto;
}
.right-side{
    margin-left:auto;
    opacity:0 !important;
    pointer-events:none !important;
}

.color-sub{
    position:absolute;
    top:20px;
    /* opacity:0; */
    /* pointer-events:none; */
}

.toolbar{
    /* position:sticky; */
    /* top:0px; */
    /* z-index:3; */

    position:relative;
    z-index:2; /* needs to be above selection which is at z-index:1 */

    background-color:var(--color-bg);
    border-radius:var(--radius);
    
    display:flex;
    align-items:center;
    gap:5px;
    padding:5px;

    justify-content:center;
    flex-wrap:wrap;
}

.vr{
    margin:7px 10px;
}

</style>
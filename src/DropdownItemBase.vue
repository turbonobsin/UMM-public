<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watchEffect } from 'vue';
import type { DropdownCont, DropdownItem, DropdownItemContext } from './components/composables/dropdown';
import DropdownItemSuper from './components/interface/ui/DropdownItemSuper.vue';
import { cursor, ev, wait } from './util';
import Dropdown from './components/Dropdown.vue';
import { useGlobalStore } from './stores/global';
import Icon from './components/Icon.vue';
import IconPlate from './components/util/IconPlate.vue';
import IconButton from './components/util/IconButton.vue';

const props = defineProps<{
    item:DropdownItem<any>;
}>();

const subOpen = ref(false);
const gs = useGlobalStore();

function onEnter(){
    subOpen.value = true;
}
function onLeave(){
    subOpen.value = false;
}

async function click(){
    if(ev(props.item.noPointerEvents)) return;
    
    let ctx:DropdownItemContext = {
        closeAfter:true
    };
    await props.item.onclick?.(props.item,ctx);
    
    if(ctx.closeAfter) gs.closeDropdowns();
}

const icon = computed(()=>{
    let id = ev(props.item.icon);

    let type = ev(props.item.type);
    if(type == "loading"){
        id = "progress_activity";
    }
    
    return id ?? "";
});

const classes = computed(()=>{
    let ar = ev(props.item.classes) ?? [];
    
    let type = ev(props.item.type);
    if(type == "loading"){
        // ar.push("shade","italic-note");
        ar.push("italic-note");
    }

    if(ev(props.item.iconOnly)){
        ar.push("icon-only");
    }
    
    return ar;
});

const type = computed(()=>{
    return ev(props.item.type);
});

const inp = useTemplateRef("inp");

onMounted(()=>{
    let t = type.value;
    if(t == "input"){
        setTimeout(()=>{
            inp.value?.focus();
        },0);
    }
});

function close(){
    gs.closeDropdowns();
}

const style = computed(()=>{
    let s = {} as any;
    let d = props.item;

    if(d.width != undefined) s.width = ev(d.width);
    if(ev(d.noShrink) == true) s['flex-shrink'] = "0";

    return s;
});

function onSubmitInp(e:Event){
    let i = inp.value;
    if(!i) return;
    props.item.onsubmit?.(i.value,close);
}

const submitData = computed(()=>{
    return ev(props.item.submitData) ?? {};
});

let dd:DropdownCont|undefined;

const elm = useTemplateRef("elm");

const ddX = ref(0);
const ddY = ref(0);

watchEffect(async ()=>{
    if(props.item.sub && subOpen.value && elm.value){ // open dropdown
        // if(dd){
        //     gs.dropdowns.delete(dd);
        //     dd = undefined;
        // }
        // dd = ev(props.item.sub);

        let r = elm.value.getBoundingClientRect();
        let margin = 0;
        let x = r.right + margin;
        let y = r.top - 2.5;

        ddX.value = x;
        ddY.value = y;

        console.log(x,y);
        
        // if(dd){
                        
            // gs.dropdowns.add(dd);
        // }
    }
    else{ // close dropdown
        // if(dd){
        //     gs.dropdowns.delete(dd);
        //     dd = undefined;
        // }
    }
});

</script>

<template>
    <div v-if="item.fullComp">
        <component :is="item.fullComp" :item></component>
    </div>
    <div v-else-if="type == 'vr'" class="vr"></div>
    <hr v-else-if="type == 'hr'"></hr>
    <div v-else-if="type == 'input'" :style class="inp-cont">
        <input :id="item.id" ref="inp" :type="submitData.inputType ?? 'text'" @input="item.oninput?.($el.value)" @keydown.enter="onSubmitInp" :placeholder="submitData.placeholder" :min="submitData.min" :max="submitData.max" :value="submitData.v">
        <IconButton icon="check" @mousedown.left="onSubmitInp"></IconButton>
    </div>
    <div v-else-if="type == 'multi' || type == 'multi-v'" class="multi-cont" :data-vertical="type == 'multi-v'">
        <DropdownItemBase v-for="item2 in item.multiItems" :item="item2"></DropdownItemBase>
    </div>
    <div v-else ref="elm" :style :class="['item',classes,'type-'+ev(item.type),{'no-pointer-evts':ev(item.noPointerEvents)}]" @mouseenter="onEnter" @mouseleave="onLeave" @mousedown.stop="click">
        <component :is="item.comp ?? DropdownItemSuper" :item>
            <template #icon>
                <div class="item-icon">
                    <IconPlate v-if="item.iconPlate" :icon :data="ev(item.iconPlate)!"></IconPlate>
                    <Icon v-else :icon :fill="ev(item.iconFilled)"></Icon>
                </div>
            </template>
            <template #label>
                <div class="item-label" :style="{textAlign:ev(item.align ?? 'left')}">
                    {{ ev(item.label) }}
                </div>
            </template>
            <!-- <template #sub v-if="$slots.sub"> -->
            <template #sub>
                <div class="sub" v-if="item.sub && subOpen" :style="{left:`${ddX}px`,top:`${ddY}px`}">
                    <Dropdown :dd="ev(item.sub)"></Dropdown>
                </div>
            </template>
        </component>
    </div>
</template>

<style scoped>

.inp-cont{
    display:flex;
    gap:5px;
    align-items:center;
}

hr{
    /* width:100%; */
    border:none;
    border-bottom:solid 1px var(--color-border);
    margin:5px -5px;
    /* opacity:0.5; */
}

.multi-cont{
    /* display:grid; */
    /* grid-template-columns:repeat(auto-fit,minmax(50px,1fr)); */
    /* grid-template-rows:1fr; */
    display:flex;
    justify-content:stretch;
    align-items:center;
    gap:5px;
}
.multi-cont[data-vertical="true"]{
    flex-direction:column;
}

.multi-cont > *{
    width:100%;
}

.multi-cont > .vr{
    width:0px;
    margin:-5px 0px;
    /* align-self:center; */
}

/*  */

.item{
    /* border-radius:3px; */
    border-radius:calc(var(--radius) / 2);
    /* display:grid; */
    /* grid-template-columns:auto 1fr; */
    display:flex;
    align-items:center;
    position:relative;
    /* font-size:14px; */
    font-size:18px;
    padding:5px;
    /* gap:5px; */
    cursor:pointer;
    color:var(--color-text);

    /* padding:10px; */
    /* margin:-5px; */
    /* border-radius:0px; */
}
.item:hover,
.item.hold{
    /* background-color:hsl(from var(--sel-bg) h s 0); */
    background-color:var(--color-bg-mute);
    /* background-color:var(--darken); */

    /* & .sub{
        display:block;
        pointer-events:all;
    } */
}
:deep(.item-icon){
    width:1.25em;
    height:1em;
    display:grid;
    place-items:center;
}
.icon-only :deep(.item-icon){
    width:1em;
    justify-content:center;
}
:deep(.item-label){
    font-size:13px;
    margin:0px 5px;
    -webkit-user-select:none;
    user-select:none;
}
.sub{
    /* position:absolute; */
    /* left:100%; */
    /* top:-2.5px; */
    /* display:none; */
    /* pointer-events:none; */

    position:fixed;
    top:0px;
    left:0px;
}
.sub:has(.dropdown.left){
    left:unset;
    right:100%;
}

.item.shade{
    background-color:var(--darken);
}

.item.no-pointer-evts{
    pointer-events:none;
}

@keyframes Loading {
    0%{
        rotate:0deg;
    }
    100%{
        rotate:360deg;
    }
}
.item.type-loading .icon{
    animation:Loading 1s linear infinite;
}

</style>
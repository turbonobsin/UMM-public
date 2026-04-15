<script setup lang="ts">
import { useGlobalStore } from '@/stores/global';
import type { DropdownCont } from '../composables/dropdown';
import { ref, useTemplateRef } from 'vue';

const gs = useGlobalStore();

const props = defineProps<{
    dd:DropdownCont;
}>();

const emit = defineEmits<{
    openAlt:[el:HTMLElement]
}>();

const altOpened = ref(false);

function open(e:MouseEvent){
    let elm = e.currentTarget as HTMLElement;
    if(!elm) return;

    if(gs.dropdowns.size != 0) gs.closeDropdowns();
    else{
        let dd = {...props.dd};
        let r = elm.getBoundingClientRect();
        elm.classList.add("hold");
        
        dd.x = r.x;
        dd.y = r.y+r.height+5;
        let beforeClose = dd.onclose;
        dd.onclose = ()=>{
            beforeClose?.();
            elm.classList.remove("hold");
        };

        gs.dropdowns.add(dd);
    }
}

const altDropdown = useTemplateRef("alt-dropdown");

function openAlt(e:MouseEvent){
    altOpened.value = !altOpened.value;
    if(altOpened.value){
        setTimeout(()=>{
            if(!altDropdown.value) return;
            emit("openAlt",altDropdown.value);
        },0);
    }
}

</script>

<template>
    <div class="dropdown-button">
        <div class="alt-dropdown" ref="alt-dropdown" :opened="altOpened"><slot name="dropdown"></slot></div>
        <slot name="button" :open :openAlt></slot>
        <!-- <IconButton icon="format_color_text" @mousedown.left="changeColor">
            <div class="color-sub">
                <input type="color" name="" id="">
            </div>
        </IconButton> -->
    </div>
</template>

<style scoped>

.dropdown-button{
    position:relative;
}

.alt-dropdown{
    position:absolute;
    bottom:5px;
    left:0px;
    display:none;
}
.alt-dropdown[opened="true"]{
    display:block;
}

</style>
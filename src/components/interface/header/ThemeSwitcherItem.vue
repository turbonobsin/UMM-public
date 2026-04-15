<script setup lang="ts">
import type { DropdownItem } from '@/components/composables/dropdown';
import Cursor2 from '@/components/Cursor2.vue';
import IconButton from '@/components/util/IconButton.vue';
import { useFileStore } from '@/stores/files';
import { useGlobalStore } from '@/stores/global';
import { activeTheme, themeMode, themeReg } from '@/themes/themes';
import { computed, onMounted, ref, useTemplateRef } from 'vue';
import { Cursor2 as c2 } from '@/util';

const gs = useGlobalStore();
const fs = useFileStore();

const props = defineProps<{
    item:DropdownItem<string>;
}>();

const frame = useTemplateRef("frame");

const id = computed(()=>{
    return props.item.custom ?? "default-light";
});

const themeData = computed(()=>{
    return themeReg[id.value];
});

function apply(){
    if(!frame.value) return;
    // let doc = frame.value.contentDocument;
    // if(!doc) return;
    let doc = frame.value;

    doc.setAttribute("data-theme",id.value);
    let t = themeReg[id.value] ?? themeReg['default-light'];
    doc.setAttribute("data-theme-style",t.dark ? "dark" : "light");
}

function iframeLoaded(){
    console.log("----iframe loaded");
    apply();
}

onMounted(()=>{
    apply();

    c._setPos(100,0,13);
});

const customDoc = `
    <html>
        <head>
            <link rel="stylesheet" href="/src/themes/themes.css">
            <style>
                body{
                    background-color:var(--color-bg);
                }
            </style>
        </head>
        <body>
            <button>Hello!</button>
            <div class="material-symbols-outlined">edit</div>
        </body>
    </html>
`;

let c = new c2();
const toggle = ref(false);

</script>

<template>
    <div class="theme-item" :data-active="activeTheme == item.custom">
        <!-- <iframe ref="frame" :srcdoc="customDoc" @load="iframeLoaded" frameborder="0"></iframe> -->
        <slot name="label"><div>{{ themeData.name }}</div></slot>
        <div class="root" ref="frame">
            <div class="bg">
                <div class="icons">
                    <button>Preview</button>
                    <!-- <IconButton @mousedown.stop :type="toggle ? 'accent' : 'transparent'" icon="add" @mousedown.left="toggle = !toggle"></IconButton> -->
                    <IconButton type="accent" icon="add"></IconButton>
                </div>
                <hr>
                <div class="icons" style="gap:0px">
                    <div>Hello!</div>
                    <Cursor2 :c color="var(--color-accent)"></Cursor2>
                </div>
                <!-- <div class="icons">
                    <IconButton icon="add"></IconButton>
                    <IconButton icon="remove"></IconButton>
                    <IconButton icon="check"></IconButton>
                </div> -->
            </div>
        </div>
    </div>
</template>

<style scoped>

:deep(.item-label){
    font-weight:bold;
    margin:0px auto;
}
.icons{
    display:flex;
    align-items:center;
    gap:5px;
}
.root{
    overflow:visible !important;
    margin:5px 0px;
}
.bg{
    background-color:var(--color-bg);
    padding:5px;
    border:solid 1px var(--color-border);
    border-radius:var(--radius);
    color:var(--color-text);
    box-shadow:var(--shadow-bottom);
}
.bg div{
    font-size:14px;
}
.bg :deep(.fake-cursor){
    position:static;
    display:inline-block;
    height:14px !important;
}
.bg hr{
    border:none;
    border-bottom:solid 1px var(--color-border);
    margin:5px;
}

iframe{
    width:100%;
    height:50px;
    border:solid 1px var(--color-border);
}

.theme-item{
    display:grid;
    /* grid-template-columns:auto 1fr; */
    grid-template-rows:1fr max-content;
    /* height:100px; */
    gap:5px;
    overflow:hidden;
}

.theme-item[data-active="true"]::before{
    content:"";
    position:absolute;
    inset:-5px;
    z-index:-1;
    background-color:var(--color-bg-mute);
}

</style>
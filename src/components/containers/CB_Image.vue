<script setup lang="ts">
import { B_Image, cursor, Note, placeCursorAt, wait } from '@/util';
import BlockBase from '../BlockBase.vue';
import { onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { joinPath } from '@/file_system';
import Icon from '../Icon.vue';
import { useDrag } from '../composables/drag';

const props = defineProps<{
    b:B_Image
}>();

const defaultURL = "empty.png";
// const defaultURL = "icons/image.svg";
const url = ref(defaultURL);

let createdUrl = "";
let noteRef:Note|undefined = undefined;

const imgLoaded = ref(false);

async function getURL(){
    imgLoaded.value = false;
    
    let note = props.b.note;
    if(!note || !note.ws || !props.b.url){
        url.value = defaultURL;
        console.warn("no valid url",note,note?.ws,props.b.url);
        return;
    }
    
    let parPath = note.getFilePath();
    // console.log("par path",`[${parPath}]`);

    let absPath = joinPath(parPath,props.b.url);
    // console.log("abs path",`[${absPath}]`,props.b.url);

    await note.ws.revokeFileURL(createdUrl);
    let imgUrl = await note.ws.createFileURL(absPath);
    // console.log("img url",imgUrl);

    // await wait(1500+Math.random()*1500); // random extra wait
    // return;

    createdUrl = imgUrl;
    noteRef = note;

    url.value = imgUrl || defaultURL;

    // console.log("........URL LOADED");

    return defaultURL;
}

onMounted(()=>{
    getURL();
});
onUnmounted(async ()=>{
    if(noteRef){
        await noteRef.ws?.revokeFileURL(createdUrl);
        noteRef = undefined;
    }
});

watch(()=>props.b.url,v=>{
    // console.log("change url",v);
    getURL();
});

function imageLoaded(e:Event){
    // console.log("...image loaded...");
    if(cursor.note?.noteId != props.b.note?.noteId){
        return;
    }
    setTimeout(()=>{
        cursor.dontAutoScroll = true;
        cursor.moveToCursor();
        cursor.dontAutoScroll = false;
    },0);

    if(url.value == defaultURL) return;

    let img = (e.target as HTMLImageElement);
    imgLoaded.value = true;
    setTimeout(()=>{
        let r = img.getBoundingClientRect();
        props.b.lastWidth = r.width;
        props.b.lastHeight = r.height;
        props.b.aspectRatio = r.width / r.height;
        // props.b.lastWidth = img.clientWidth;
        // props.b.lastHeight = img.clientHeight;
        // props.b.lastHeight = (e.target as HTMLImageElement).clientHeight;
        // console.log("set last w/h",props.b.lastWidth,props.b.lastHeight);
    },0);
}

const base = useTemplateRef("base");
const img = useTemplateRef("img");

function startColumnResize(e:MouseEvent) {
    let elm2 = base.value?.$el as HTMLElement|undefined;
    let elm3 = img.value as HTMLElement|undefined;
    if(!elm2 || !elm3) return;
    // const startWidth = props.b.w;
    const startWidth = elm3.offsetWidth;
    let elm = e.target as HTMLElement;

    useDrag({
        onStart(e){
            elm.classList.add("hold");
        },
        onMove(ev, dx) {
            // props.b.columns[index].width = Math.max(40, startWidth + dx);
            // let scale = 1 / elm2.offsetWidth;
            // props.b.w = Math.max(0.02,startWidth+dx*scale);

            let w = Math.max(40,startWidth+dx);
            // props.b.w = w/elm2.offsetWidth;
            let parW = 600;
            if(props.b.parent){
                parW = props.b.parent.getElm()?.offsetWidth ?? 600;
            }
            props.b.w = w/parW;
        },
        onEnd(e){
            elm.classList.remove("hold");
            props.b.note?.applyAction("resize-image");
            cursor.startHA("add-custom");
            props.b.addModifyChangeSync();
        }
    }).handleMouseDown(e);
}

</script>

<template>
    <BlockBase :b ref="base" @contextmenu.prevent :style="{width:`${b.w*100}%`,marginLeft:'0px'}">
        <!-- <div class="block block-image"> -->
            <div class="img-cont">
                <div class="col-resize-handle" @mousedown="startColumnResize($event)"></div>
                <!-- <img class="image" :src="b.url || '/src/assets/theme_background.png'"> -->
                <div class="loading-img" v-if="!imgLoaded">
                    <Icon icon="progress_activity" class="loading-icon"></Icon>
                </div>
                <img ref="img" :class="['image',{unloaded:!imgLoaded}]" :style="{'--last-height':b.lastHeight+'px','--last-width':b.lastWidth+'px','--arat':b.aspectRatio}" :src="url" @load="imageLoaded">
                <!-- <component class="main-text" v-if="b.main" :is="b.main.comp" :b="b.main" :key="b.main.bid"></component> -->
            </div>
            <div class="caption-container">
                <!-- <component class="image-caption" v-if="b.caption" :is="b.caption.comp" :b="b.caption" :key="b.caption.bid"></component> -->
                <div v-for="item in b.list" :key="item.bid" class="image-caption">
                    <component :is="item.comp" :b="item" :key="item.bid"></component>
                </div>
            </div>
            <!-- <div>
                <h1>YOUTUBE</h1>
                <iframe width="560" height="315" src="https://www.youtube-nocookie.com/embed/StEyfM0B7g4?si=ynmECynjeXjO4ho5" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
            </div> -->
        <!-- </div> -->
    </BlockBase>
</template>

<style scoped>

.col-resize-handle{
    position:absolute;
    top:0px;
    right:-3px;
    width:6px;
    cursor:col-resize;
    height:100%;
    z-index:10;
    background-color:transparent;
    transition:background-color 0.2s;
    /* border-radius:2px; */
}
.col-resize-handle:hover,
.col-resize-handle.hold{
    background-color:var(--sel-bg);
}

/*  */

.block-image{
    /* width:30%; */
    /* width:90%; */
    width:100%;
    margin-inline:auto;
    margin-block:1em;
}
.image{
    /* outline:solid 1px var(--border-card); */
    outline:solid 1px var(--color-border);
    width:100%;
    border-radius:var(--radius);
}
.image.unloaded{
    /* width:var(--last-width,0px); */
    /* height:var(--last-height,0px); */
    aspect-ratio:var(--arat,1);
    /* background-image:url(/public/icons/image.svg); */
    background-repeat:no-repeat;
    background-position:center center;
    background-size:50px;
    opacity:0.5;

    /* background-color:var(--lighten); */
    background-color:var(--color-bg-mute);
}
.img-cont{
    position:relative;
}
.loading-img{
    pointer-events:none;
    width:100%;
    height:100%;
    position:absolute;
    display:grid;
    place-items:center;
}
.loading-icon{
    font-size:32px;
    color:var(--color-text-soft);
    animation:LoadingIcon 1s linear infinite;
    pointer-events:none;
    -webkit-user-select:none;
    user-select:none !important;
}
@keyframes LoadingIcon{
    0%{
        rotate:0deg;
    }
    100%{
        rotate:360deg;
    }
}
.caption-container{
    margin-left:1em;
}
.image-caption{
    font-size:12px;
    /* opacity:0.5; */ /* disabled for now -- making the caption less opacity when not hovered */
    transition:opacity 0.2s;
}
.block-image:hover .image-caption{
    opacity:1;
}

/* .img-cont{
    display:grid;
    grid-template-columns:1fr 20px;
    position:relative;
}

.main-text{
    height:100%;
    font-size:50px;
} */

</style>
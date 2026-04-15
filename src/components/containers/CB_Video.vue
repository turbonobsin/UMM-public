<script setup lang="ts">
import { B_Image, B_Video, B_VideoItem, createBlankTextBlock, cursor, Note, placeCursorAt, wait } from '@/util';
import BlockBase from '../BlockBase.vue';
import { onErrorCaptured, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { joinPath } from '@/file_system';
import Icon from '../Icon.vue';
import { useDrag } from '../composables/drag';
import YoutubePlayer from "youtube-player";
import type { YouTubePlayer } from 'youtube-player/dist/types';
import IconButton from '../util/IconButton.vue';

// 5 stopped, 2 paused, 1 playing

const props = defineProps<{
    b:B_Video
}>();

const defaultURL = "empty.png";
const url = ref(defaultURL);

let createdUrl = "";
let noteRef:Note|undefined = undefined;

const imgLoaded = ref(false);

async function getURL(){
    imgLoaded.value = false;
    if(!props.b.data.data) return;
    if(props.b.data.data.type != "local") return;

    let vPath = props.b.data.data.path;
    
    let note = props.b.note;
    if(!note || !note.ws || !vPath){
        url.value = defaultURL;
        console.warn("no valid url",note,note?.ws,vPath);
        return;
    }
    
    let parPath = note.getFilePath();

    let absPath = joinPath(parPath,vPath);

    await note.ws.revokeFileURL(createdUrl);
    let imgUrl = await note.ws.createFileURL(absPath);

    createdUrl = imgUrl;
    noteRef = note;

    url.value = imgUrl || defaultURL;

    return defaultURL;
}


let yt:YouTubePlayer;
const video = useTemplateRef("video");

async function loadYouTubePlayer(){
    imgLoaded.value = false;
    let d = props.b.data.data;
    if(!d) return;
    if(d.type != "youtube") return;

    
    if(!video.value){
        console.error("couldn't find video container to load into");
        return;
    }
    yt = YoutubePlayer(video.value);
    await yt.loadVideoById(d.id);
    console.log("::: START play of YT video");
    await yt.stopVideo();
    // await yt.playVideo();
    // console.log("::: STOP play of YT video");

    imgLoaded.value = true;

    console.log("STATE [0]::::::",await yt.getPlayerState());
    
}

(window as any).YT = ()=>{
    return yt;
};

onMounted(()=>{
    getURL();

    if(props.b.data.data?.type == "youtube") loadYouTubePlayer();
});
onUnmounted(async ()=>{
    if(noteRef){
        await noteRef.ws?.revokeFileURL(createdUrl);
        noteRef = undefined;
    }

    if(yt) yt.destroy();
});

// vvv - in progress
// watch(()=>props.b.url,v=>{
//     // console.log("change url",v);
//     getURL();
// });

// vvv - in progress
// function imageLoaded(e:Event){
//     if(cursor.note?.noteId != props.b.note?.noteId){
//         return;
//     }
//     setTimeout(()=>{
//         cursor.dontAutoScroll = true;
//         cursor.moveToCursor();
//         cursor.dontAutoScroll = false;
//     },0);

//     if(url.value == defaultURL) return;

//     let img = (e.target as HTMLImageElement);
//     imgLoaded.value = true;
//     setTimeout(()=>{
//         let r = img.getBoundingClientRect();
//         props.b.lastWidth = r.width;
//         props.b.lastHeight = r.height;
//         props.b.aspectRatio = r.width / r.height;
//     },0);
// }

const base = useTemplateRef("base");
// const img = useTemplateRef("img");

// function startColumnResize(e:MouseEvent) {
//     let elm2 = base.value?.$el as HTMLElement|undefined;
//     let elm3 = img.value as HTMLElement|undefined;
//     if(!elm2 || !elm3) return;
//     // const startWidth = props.b.w;
//     const startWidth = elm3.offsetWidth;
//     let elm = e.target as HTMLElement;

//     useDrag({
//         onStart(e){
//             elm.classList.add("hold");
//         },
//         onMove(ev, dx) {
//             // props.b.columns[index].width = Math.max(40, startWidth + dx);
//             // let scale = 1 / elm2.offsetWidth;
//             // props.b.w = Math.max(0.02,startWidth+dx*scale);

//             let w = Math.max(40,startWidth+dx);
//             // props.b.w = w/elm2.offsetWidth;
//             let parW = 600;
//             if(props.b.parent){
//                 parW = props.b.parent.getElm()?.offsetWidth ?? 600;
//             }
//             props.b.w = w/parW;
//         },
//         onEnd(e){
//             elm.classList.remove("hold");
//             props.b.note?.applyAction("resize-image");
//             cursor.startHA("add-custom");
//             props.b.addModifyChangeSync();
//         }
//     }).handleMouseDown(e);
// }

async function addSingleNote(){
    if(!yt) return;
    let timestamp = await yt.getCurrentTime();

    cursor.startHA("add-custom");

    let vb = props.b;
    vb.addTimestamp(timestamp);
}

function getFormattedTimestamp(seconds:number){
    seconds = Math.floor(seconds);
    if(seconds == 0) return "00:00";
    
    let hours = Math.floor(seconds/3600);
    seconds -= hours*3600;

    let mins = Math.floor(seconds/60);
    seconds -= mins*60;

    let s = seconds.toString().padStart(2,"0").substring(0,2);
    s = mins.toString().padStart(2,"0").substring(0,2) + ":" + s;
    if(hours > 0) s = hours.toString().padStart(2,"0").substring(0,2) + ":" + s;

    return s;
    // console.log("STATE::::::",await yt.getPlayerState());
    // let date = new Date();
    // date.setSeconds(seconds);
    // return date.toLocaleTimeString([],{timeStyle:"short"});
}

async function seek(seconds:number){
    if(!yt) return;
    let state = await yt.getPlayerState();

    // let onReady = async ()=>{
    //     console.warn("------READY");
    //     await yt.seekTo(seconds,true);
    // };
    // yt.on("ready",onReady);

    // if it's not playing
    // if(state != 1) await yt.playVideo();

    await yt.seekTo(seconds,true);
}

function removeItem(item:B_VideoItem){
    item.removeSelf();
}

// https://www.youtube.com/watch?v=9MBLHvmpXqU&list=RD9MBLHvmpXqU&start_radio=1

async function scroll(){
    cursor.dontAutoScroll = true;
    cursor.moveToCursor();
    cursor.dontAutoScroll = false;
}

</script>

<template>
    <BlockBase :b ref="base" @contextmenu.prevent :style="{width:`${b.data.w*100}%`,marginLeft:'0px'}">
        <div class="img-cont">
            <!-- <h1>Video test</h1> -->
            <div class="loading-img" v-if="!imgLoaded">
                <Icon icon="progress_activity" class="loading-icon"></Icon>
            </div>
            <div class="video-cont" ref="video"></div>
            <!-- <div class="col-resize-handle" @mousedown="startColumnResize($event)"></div>
            <div class="loading-img" v-if="!imgLoaded">
                <Icon icon="progress_activity" class="loading-icon"></Icon>
            </div>
            <img ref="img" :class="['image',{unloaded:!imgLoaded}]" :style="{'--last-height':b.lastHeight+'px','--last-width':b.lastWidth+'px','--arat':b.aspectRatio}" :src="url" @load="imageLoaded"> -->
        </div>
        <div class="caption-container">
            <div class="ops">
                <IconButton :icon="b.data.open ? 'keyboard_arrow_down' : 'keyboard_arrow_right'" @mousedown.left.stop="b.toggleOpen()"></IconButton>
                <div class="vr"></div>
                <IconButton icon="add" @click.stop="addSingleNote">Add Note</IconButton>
                <IconButton style="margin-left:auto" :icon="b.data.useScroll ? 'expand_all' : 'collapse_all'" @mousedown.stop="b.toggleUseScroll()"></IconButton>
            </div>
            <hr>
            <div class="item-cont" @scroll="scroll" :data-use-scroll="b.data.useScroll">
                <div v-for="item in b.list" :key="item.bid" class="image-caption" v-if="b.data.open">
                    <div class="pre-ops">
                        <IconButton icon="more_vert" type="transparent"></IconButton>
                        <div class="timestamp-cont" v-if="item.data && item instanceof B_VideoItem && item.data.type == 'single'" @mousedown.left.stop="seek(item.data.timestamp)">
                            <button class="timestamp" icon="" >{{ getFormattedTimestamp(item.data.timestamp) }}</button>
                        </div>
                        <IconButton class="b-remove" icon="remove" @click.stop="removeItem(item)"></IconButton>
                    </div>
                    <div class="note-cont">
                        <component :is="item.comp" :b="item" :key="item.bid"></component>
                    </div>
                </div>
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

.item-cont{
    padding-right:1em;
}
.item-cont[data-use-scroll="true"]{
    max-height:500px;
    overflow:auto;
    overflow-x:hidden;
}

.note-cont{
    margin-left:36px;
}
.b-remove{
    margin-left:auto;
    opacity:0;
    pointer-events:none;
}
.image-caption:hover .b-remove{
    opacity:1;
    pointer-events:all;
}

.video-cont{
    
}

.timestamp-cont{
    display:flex;
    flex-direction:column;
    /* justify-content:center; */
}
.timestamp{
    
}

hr{
    border:none;
    border-bottom:solid 1px var(--color-border);
}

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
}
.col-resize-handle:hover,
.col-resize-handle.hold{
    background-color:var(--sel-bg);
}

/*  */

.ops{
    margin-top:5px;
    display:flex;
    align-items:center;
    gap:5px;
}
.pre-ops{
    margin-top:5px;
}
/* .ops > *:not(div.vr){ */
    /* margin-top:5px; */
/* } */

.block-image{
    width:100%;
    margin-inline:auto;
    margin-block:1em;
}
.image{
    outline:solid 1px var(--color-border);
    width:100%;
    border-radius:var(--radius);
}
.image.unloaded{
    aspect-ratio:var(--arat,1);
    background-repeat:no-repeat;
    background-position:center center;
    background-size:50px;
    opacity:0.5;

    background-color:var(--color-bg-mute);
}
.img-cont{
    position:relative;
    width:640px;
    height:360px;
    border-radius:var(--radius);
    overflow:hidden;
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
    width:100%;
}
.image-caption{
    font-size:14px;
    transition:opacity 0.2s;

    display:grid;
    /* grid-template-columns:auto 1fr auto; */
    grid-template-rows:auto 1fr;
    margin-top:5px;
    gap:10px;
}
.image-caption:not(:last-child){
    border-bottom:solid 1px var(--color-border);
}
.pre-ops{
    display:grid;
    grid-template-columns:max-content 100px auto;
    align-items:center;
    gap:10px;
    /* border-top:solid  */
}
.block-image:hover .image-caption{
    opacity:1;
}

</style>
<script setup lang="ts">
import { useDrag } from '@/components/composables/drag';
import IconButton from '@/components/util/IconButton.vue';
import { resolvePath } from '@/file_system';
import { useFileStore, type GenericOpenableFile } from '@/stores/files';
import { onUnmounted, ref, useTemplateRef } from 'vue';

const fs = useFileStore();

const hover = ref(false);

const props = defineProps<{
    f:GenericOpenableFile;
    i:number;
}>();

const cont = useTemplateRef("cont");

let sx = 0;
let sy = 0;
let hoverElm:HTMLElement|undefined = undefined;
const hoverInd = ref(-1);
const hovering = ref(false);

function click(e:MouseEvent){
    if(!props.f.path.startsWith("#")) fs.gotoFolder(resolvePath(props.f.path)[0]);
    fs.openFile(props.f);

    useDrag({
        async onStart(e){
            let v = cont.value;
            if(!v) return;
            
            // sx = v.offsetLeft;
            // sy = v.offsetTop;
            // // sx = 0;
            // // sy = 0;
            // // await wait(0);

            // if(hoverElm) hoverElm.remove();
            // hoverElm = v.cloneNode(true) as HTMLElement;

            // hoverElm.style.top = "0px";
            // hoverElm.style.left = "0px";
            // hoverElm.style.position = "absolute";
            // hoverElm.style.translate = `${sx}px ${sy}px`;
            // hoverElm.classList.add("hold","active");

            // v.classList.add("hidden");
            // hoverInd.value = props.i;
            // hovering.value = true;
            
            // v.parentElement?.appendChild(hoverElm);

            // v.style.pointerEvents = "none";
        },
        onMove(ev, dx, dy, dirX) {
            // props.b.columns[index].width = Math.max(40, startWidth + dx);

            let v = cont.value;
            if(!v) return;

            if(!hoverElm){ // <-- this block of code is so that it doesn't start immediately but requires you to pull a little bit before the move would start
                if(Math.abs(dx) < 5) return;

                // start...
                sx = v.offsetLeft;
                sy = v.offsetTop;

                // if(hoverElm) hoverElm.remove();
                hoverElm = v.cloneNode(true) as HTMLElement;

                hoverElm.style.top = "0px";
                hoverElm.style.left = "0px";
                hoverElm.style.position = "absolute";
                hoverElm.style.translate = `${sx}px ${sy}px`;
                hoverElm.classList.add("hold","active");

                v.classList.add("hidden");
                hoverInd.value = props.i;
                hovering.value = true;
                
                v.parentElement?.appendChild(hoverElm);
            }

            // v.style.translate = `${dx}px ${dy}px`;
            if(hoverElm) hoverElm.style.translate = `${sx+dx}px ${sy}px`;

            checkCollision(dx,dirX);
        },
        onEnd(e){
            hoverElm?.remove();
            hoverElm = undefined;

            if(cont.value) cont.value.classList.remove("hidden");
            
            hoverInd.value = -1;
            hovering.value = false;

            // v.style.translate = null!;
            // v.style.pointerEvents = null!;
        }
    }).handleMouseDown(e);
}

function checkCollision(dx:number,dirX:number){
    if(dirX == 0) return;
    let v = cont.value;
    if(!v) return;
    // let x = v.offsetLeft+sx+dx + v.offsetWidth/2;
    // let x = v.offsetLeft+dx + v.offsetWidth/2;
    let x = sx + dx + (hoverElm?.offsetWidth ?? 0)/2;

    let closestDist = 99999;
    let closestInd = props.i;
    // let total = 0;
    // let closest:HTMLElement|undefined = undefined;

    let i = 0;
    let test = (thresholdCheck:boolean)=>{
        if(v.parentElement) for(const c of [...v.parentElement.children] as HTMLElement[]){
            let x2 = c.offsetLeft + c.offsetWidth/2;

            if(dirX < 0 && i > props.i){
                i++;
                continue;
            }
            if(dirX > 0 && i < props.i){
                i++;
                continue;
            }
            // console.log("DIR:::",dirX);

            if(i == 0 && x < x2){
                closestInd = 0;
                break;
            }
            
            let dist = Math.abs(x2 - x);
            if(dist < closestDist && (thresholdCheck ? dist < 50 : true)){
                // total = x2+dx;
                closestDist = dist;
                closestInd = i;
                // closest = c;
            }

            i++;
        }
    };
    // test(true);
    // if(closestDist == 99999) test(false);
    test(false);

    if(closestInd != props.i){
        // console.log("move to:",closestInd,"from",props.i);
        // let beforeX = v.offsetLeft+sx+dx;
        fs.openedFiles.splice(props.i,1);
        fs.openedFiles.splice(closestInd,0,props.f);

        // sx -= dx;
        // sx = total;
        // sx = -closest!.offsetWidth;
        // setTimeout(()=>{
            // let afterX = v.offsetLeft;
            // console.log("jump",beforeX,afterX)
            // sx = beforeX - afterX;
            // sx = v!.offsetWidth/2;
            // dEvt?.reset();
        // },0);
    }
}

function closeFile(){
    if(!props.f.saved && !confirm("This filed has unsaved changes, close without saving?")){
        return;
    }

    fs.closeFile(props.f);
}

onUnmounted(()=>{
    if(hoverElm) hoverElm.remove();
});

</script>

<template>
    <div ref="cont" :class="['opened-files-list-item',{active:fs.activeFile?.path == f.path,hidden:hovering}]" @mousedown="click" @mouseenter="hover = true" @mouseleave="hover = false">
        <div class="label">{{ f.name }}</div>
        <!-- <div>{{ f.saved }} - {{ hover }} - {{ hoverElm != undefined }}</div> -->
        <!-- <div v-if="!f.saved" class="save-dot"></div> -->
        <!-- <IconButton v-if="!f.saved" icon="fiber_manual_record" :fill="true" type="transparent" class="save-dot2"></IconButton> -->
        <IconButton :fill="!f.saved && !hover" :icon="f.saved || hover ? 'close' : 'fiber_manual_record'" type="transparent" :class="['b-close',{saved:f.saved}]" @mousedown.stop="" @click.stop="closeFile"></IconButton>
    </div>
</template>

<style scoped>

.label{
    width:max-content;
}

.opened-files-list-item:hover .b-close{
    /* display:inline-block; */
    opacity:1;
}
.b-close.saved{
    opacity:1;
}
.b-close{
    margin-right:-5px;
}

.opened-files-list-item{
    display:flex;
    justify-content:center;
    align-items:center;
    gap:5px;
    padding:5px 10px;
    font-size:13px;
    border-radius:var(--radius);

    -webkit-user-select:none;
    user-select:none;

    cursor:pointer;
}
.opened-files-list-item:hover,
.opened-files-list-item.hold{
    background-color:var(--color-bg-soft);
}
.opened-files-list-item.active{
    background-color:var(--color-bg-mute);
    /* border-bottom:solid 1px var(--color-accent); */
}
.opened-files-list-item.hidden{
    opacity:0;
}

.save-dot{
    width:0.6em;
    aspect-ratio:1;
    background-color:currentColor;
    border-radius:50%;
}

</style>
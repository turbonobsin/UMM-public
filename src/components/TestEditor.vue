<script setup lang="ts">
import { B_TextPart, comparePaths, cursor, getSelectionRects, mouseCoords, Note, placeCursorAt, startDragging, TMPDEBUG, wait, zws, type Rect, type SelRect } from '@/util';
import { onBeforeUnmount, onMounted, onUnmounted, ref, toRaw, useTemplateRef, watch, watchEffect } from 'vue';
import SelRange from './SelRange.vue';
import Cursor2 from './Cursor2.vue';
import { useGlobalStore } from '@/stores/global';
import { storeToRefs } from 'pinia';
import Icon from './Icon.vue';
import Dropdown from './Dropdown.vue';
import type { DropdownCont } from './composables/dropdown';
import HistoryPanel from './interface/history/HistoryPanel.vue';

const gs = useGlobalStore();
// const {
//     selCan,
//     selCtx
// } = storeToRefs(gs);

const props = defineProps<{
    note:Note;
    color:string;
}>();

// let lastCursorPart:B_TextPart|undefined;
// let lastCursorSi = -1;

// watch(()=>[cursor.si,cursor.part],()=>{
//     if(props.note.noteId != cursor.note?.noteId) return; // don't calc if not in this note
    
//     let spot = cursor.part;
//     let si = cursor.si;
//     if(spot == lastCursorPart && si == lastCursorSi){
//         // console.log("returned");
//         return;
//     }

//     console.log("cursor loc changed",si,spot?.span);

//     lastCursorPart = toRaw(spot);
//     lastCursorSi = si;

//     // 

//     cursor.moveToCursor();
// });


const list = props.note.lines;

const mouseDown2 = ref<boolean[]>([false,false,false]);

let wasValidMouseDown = false;
async function onDown(e:MouseEvent,isMove=false){
    // let s = getSelection();
    // if(s) if(s.rangeCount != 0){
        // let r = s.getRangeAt(0);
        // console.log(r.collapsed);
    // }

    wasValidMouseDown = true;

    // console.log("down",editorCont.value);

    if(editorCont.value){
        let r = editorCont.value.getBoundingClientRect();
        // 20 is about perfect for scrollbar width but a little extra padding might be better if you aren't as accurate clicking the scrollbar
        // if(e.clientX - editorCont.value.offsetLeft > editorCont.value.offsetWidth-50){
        if(e.clientX - r.left > editorCont.value.offsetWidth-50){
            // console.warn("out of bounds");
            return;
        }
    }

    if(e.button == 2){
        onContext(e);
    }

    mouseDown2.value[e.button] = true;
    
    e.stopImmediatePropagation();
    e.stopPropagation();

    let lastNote = cursor.note;
    // cursor.note = props.note; // NEW: <-- move the cursor to this note... -- fix: this had to go before placeCursorAt would run
    if(!cursor.attachToNote(props.note)) return; // <-- same as above but has validation, return if failed
    
    let pos = await placeCursorAt(e.clientX,e.clientY);
    // console.log("NODE",pos?.offsetNode); // DEBUG
    if(!pos){
        console.error("no pos here");
        // cursor.note = lastNote;
        cursor.attachToNote(lastNote);

        // ...clicked somewhere where there was either no part or it wasn't in this note
        
        return;
    }

    let newPart = props.note.getPartByNode(pos.offsetNode);
    if(!newPart){
        console.warn("couldn't find part in this note for that node",props.note.noteId,pos.offsetNode);
        return;
    }
    let newNode = pos.offsetNode as Node|undefined;
    let newSi = pos.offset;

    let res = cursor.getCorrectNewNode(newPart,newNode,newSi);
    if(res){
        newPart = res.newPart;
        newNode = res.newNode;
        newSi = res.newSi;
    }

    cursor.part = newPart;
    if(TMPDEBUG) cursor.node = newNode;
    cursor.si = newSi;

    // console.log("click:",cursor.part,cursor.node,cursor.si); // DEBUG
    if(cursor.node?.nodeType != document.TEXT_NODE){
        console.warn("wasn't a node!",cursor.node?.nodeType);
        // return;
    }

    if(!isMove){
        cursor.setStart();
        clearSel();
    }
    if(!cursor.dragging) cursor.dontAutoScroll = true; // <-- so that you can click to place the cursor outside of the auto scroll regions
    cursor.moveToCursor(e);
    cursor.dontAutoScroll = false;

    // console.log(mouseCoords.dist);
    if(mouseCoords.dist >= 5) return;

    // NOTE: DISABLE to make temp selection work
    // await wait(0);
    // cursor.moveToCursor();
}

let lastMove = -99999;
async function onMove(e:MouseEvent){
    if(mouseDown2.value[0]){

        let now = performance.now();
		let time = now - lastMove;
		if(time < 17) return; // let's just cap it at 60 fps roughly for now

		lastMove = now;

        // let s = getSelection();
        // console.log(s?.rangeCount);
        
        cursor.saveSel();
        // return;
        cursor.dragging = true;
        await onDown(e,true);

        if(!cursor.dragging) return;
        compNewSel(); // <-- might not be needed now bc of the watch
    }
}

async function onUp(e:MouseEvent){
    if(!wasValidMouseDown) return; // <-- so that an onUp even can only happen after a mouse down on this and nothing else
    wasValidMouseDown = false;
    
    cursor.saveSel();
    
    mouseDown2.value[e.button] = false;
    cursor.dragging = false;
    // newSel.value = [];
    
    if(!props.note) return;

    // let s = getSelection();
    // if(!s) return;
    // if(s.rangeCount == 0) return;
    // let r = s.getRangeAt(0);
    // console.log(r);
    // if(!r?.collapsed) return;
    
    // // vvv - this fixes issue with clicking needing to refocus
    // // setTimeout(()=>{
    //     // console.log("re focus");
    //     // this.note?.focusInp2(); // <-- NEW NOT SURE IF THIS IS OK HERE
    //     // note.focusInp2();
    // // },0);

    await wait(0);
    cursor.dontAutoScroll = true;
    cursor.moveToCursor();
    cursor.dontAutoScroll = false;
}

let lastVal = "";
let editor = useTemplateRef("editor");
// let mainInp = useTemplateRef("main-inp");
onMounted(()=>{
    lastVal = editor.value?.innerHTML ?? "";
    props.note.chunkS = 0;
    props.note.chunkE = 1;
});

// setInterval(async ()=>{
//     let n = props.note;
//     if(cursor.note?.noteId != n.noteId) return;
//     let i = cursor.part?.getRootBlock().getIndex();
//     await wait(10);
//     if(i != undefined){
//         let tol = 30;
//         n.chunkS = i-tol;
//         n.chunkE = i+tol;

//         n.chunkS = Math.max(0,Math.min(n.lines.length,n.chunkS));
//         n.chunkE = Math.max(0,Math.min(n.lines.length,n.chunkE));
//     }
// },10);
// if(true) setInterval(()=>{
//     let n = props.note;
//     let end = n.lines[n.chunkE-1];
//     let tol = -500;
//     if(end && performance.now() > 1500){
//         let bottom = end.getElm() as HTMLElement;
//         let h = n.getScrollBottom();
//         if(bottom){
//             // let top = bottom.offsetTop + n.scrollY;
//             let top = bottom.offsetTop;
//             console.log(top,top + bottom.offsetHeight,h-tol);
//             if(top > h-tol){
//                 if(n.chunkE > 0) n.chunkE--;
//             }
//             else if(top + bottom.offsetHeight < h-tol) n.chunkE++;
//         }
//     }

//     let start = n.lines[n.chunkS];
//     if(start){
//         let topE = start.getElm() as HTMLElement;
//         if(topE){
//             let top = topE.offsetTop;
//             if(top > tol){
//                 n.chunkS++;
//             }
//             else if(top + topE.offsetHeight < tol) if(n.chunkS > 0) n.chunkS--;
//         }
//     }
// },250);

defineExpose({
    focusInp:()=>{
        // setTimeout(()=>mainInp.value?.focus(),0);
    }
});

// const newSelData = {
//     scrollX:
// };
const newSel = ref<SelRect[]>([]);

let lastCompSelUpdate = -99999;

function clearSel(){
    let can = gs.selCan;
    let ctx = gs.selCtx;
    if(!can || !ctx) return;

    // ctx.clearRect(0,0,can.width,can.height);
    can.width = innerWidth;
    can.height = innerHeight;
    newSel.value = []; // actually clear the rects haha
}
function drawSel(){
    if(cursor.note?.noteId != props.note.noteId) return; // don't comp if it's not this note
    
    let can = gs.selCan;
    let ctx = gs.selCtx;
    if(!can || !ctx) return;

    // ctx.clearRect(0,0,can.width,can.height);
    can.width = innerWidth;
    can.height = innerHeight;

    // console.log("Draw sel",newSel.value.length);

    // if(newSel.value.length == 0) return; // no need to loop

    ctx.fillStyle = "dodgerblue";
    ctx.globalAlpha = 0.3;

    for(const s of newSel.value){
        // let fx = s.x - (editorCont.value?.scrollLeft ?? 0);
        // let fy = s.y - (editorCont.value?.scrollTop ?? 0);
        let fx = s.x - props.note.scrollX;
        let fy = s.y - props.note.scrollY;

        if(fy > innerHeight) continue; // clip bottom of screen
        if(fy+s.h < 0) continue; // clip top of screen
        
        ctx.fillRect(fx,fy,s.w,s.h);
    }
}

let scrollListener = (e:Event)=>{
    // compNewSel();
    drawSel();
};
onMounted(()=>{
    // window.onLoadEditorCont = ()=>{
    //     editorCont?.addEventListener("scroll",scrollListener);
    // };

    // if(editorCont.value){
    //     console.error("....added scroll listener");
    //     editorCont.value.addEventListener("scroll",scrollListener);
    // }
    // else{
    //     console.error("NO EDITOR CONT",props.note.noteId);
    // }

    let n = props.note;
    n.getEditorCont()?.addEventListener("scroll",scrollListener);

    n.getEditor();
    n.getEditorCont();

    n.focusFirstPart().then(()=>{
        n.mainInp?.focus();
    });
    cursor.clearSel(true);

    // 

    // watch(cursor.updateSelFlag,async v=>{
    watchEffect(async ()=>{ // <-- changing this to watchEffect from watch is what fixed the problem where the selection wouldn't show up visually
        let v = cursor.updateSelFlag.value;
        // console.log("--------------UPDAET FALG",v);
        if(!v) return;
        if(cursor.note?.noteId != props.note.noteId) return;
        // console.log("change",v); // <-- still probably gets called too much

        cursor.updateSelFlag.value = false; // <-- maybe if this is before the wait then the glitch won't happen <-- nope it was the watch above
        
        if(!v) return;
        await wait(0);
        
        // let now = performance.now();
        // let time = now - lastMove2;
        // if(time < 17) return; // let's just cap it at 60 fps roughly for now

        // lastMove2 = now;

        // cursor.updateSelFlag.value = false;
        
        compNewSel();
    });
});
onBeforeUnmount(()=>{
    let n = props.note;
    n.getEditorCont()?.removeEventListener("scroll",scrollListener);
});
onUnmounted(()=>{
    // editorCont?.removeEventListener("scroll",scrollListener);
    
    let n = props.note;
    n.editor = undefined;
    n.editorCont = undefined;
});

function* nodesInRange_og(range: Range){
    const walker = document.createTreeWalker(
        range.commonAncestorContainer,
        NodeFilter.SHOW_TEXT,
        {
            acceptNode(node){
                // Skip empty text nodes
                if (!node.nodeValue || !node.nodeValue.trim()) {
                    return NodeFilter.FILTER_REJECT;
                }
                return NodeFilter.FILTER_ACCEPT;
            }
        }
    );

    let node = walker.currentNode as Node|undefined;

    while (node) {
        if (range.intersectsNode(node)) {
            yield node;
        }
        node = walker.nextNode() as Node|undefined;
    }
}

/**
 * @note IMPORTANT: startNode must be before endNode!
 */
function getTextNodesBetween(startNode:Node,endNode:Node){
    const root = props.note.getEditor(); // root
    if(!root){
        console.warn("couldn't walk, no root");
        return;
    }
    const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT,
        null
    );

    const nodes:Node[] = [];
    let node = walker.currentNode as Node|undefined;

    // Move walker to the first relevant node
    walker.currentNode = startNode;

    while (node) {
        if(!node) break;
        nodes.push(node);
        if (node === endNode) break;
        node = walker.nextNode() as Node|undefined;
    }

    return nodes;
}

function getTextNodesInRange(startNode: Node, endNode: Node): Text[] {
    const range = document.createRange();
    range.setStart(startNode, 0);
    range.setEnd(endNode, endNode.textContent?.length ?? 0);

    const root = range.commonAncestorContainer;

    const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT,
        {
            acceptNode(node) {
                // Only accept nodes that intersect the range
                return range.intersectsNode(node)
                    ? NodeFilter.FILTER_ACCEPT
                    : NodeFilter.FILTER_REJECT;
            }
        }
    );

    const result: Text[] = [];
    let node = walker.nextNode();

    while (node) {
        result.push(node as Text);
        node = walker.nextNode();
    }

    return result;
}

// replaced by getTextRects above
function getRectsForTextNode(node:Node,startOffset:number,endOffset:number){
    const r = document.createRange();

    r.setStart(node, startOffset);
    r.setEnd(node, endOffset);

    return Array.from(r.getClientRects());
}

async function compNewSel(){
    // console.log("recomp");

    if(cursor.note?.noteId != props.note.noteId) return; // don't comp if it's not this note

    if(!cursor.tmpSel?.enabled){
        clearSel();
        return;
    }

    // console.warn(">>> RECOMP [2]!!");

    let now = performance.now();
    let dif = now - lastCompSelUpdate;
    // console.log(">> dif",dif,lastCompSelUpdate);
    if(dif < 0) return;
    // if(dif < 5) return;
    // if(dif < 500) return;

    lastCompSelUpdate = now;

    // 

    // console.log(">> ENTER!");
    
    let ar:SelRect[] = [];

    let startPart = cursor.tmpSel.startPart;
    let startI = cursor.tmpSel.startI;
    let endPart = cursor.tmpSel.endPart as B_TextPart;
    let endI = cursor.tmpSel.endI;

    if(cursor.dragging){
        startPart = cursor.startPart;
        startI = cursor.startSi;
        endPart = cursor.part as B_TextPart;
        endI = cursor.si;
    }

    // if(!cursor.startPart || !cursor.startPart.span){ // <-- not sure if these are needed anymore??
    if(!startPart){
        // console.warn("no start",cursor.startPart);
        return;
    }
    // if(!cursor.part || !(cursor.part as B_TextPart).span){
    if(!endPart){
        console.warn("no end",endPart);
        return;
    }

    // let r = document.createRange();

    // let part1 = cursor.note?.partMap.get(+(cursor.tmpSel.startNode?.parentElement?.parentElement?.getAttribute("pid") ?? ''));
    // let part2 = cursor.note?.partMap.get(+(cursor.tmpSel.endNode?.parentElement?.parentElement?.getAttribute("pid") ?? ''));
    let part1 = startPart;
    let part2 = endPart;
    let part1Si = startI;
    let part2Si = endI;

    if(!part1 || !part2){
        console.warn("part 1 or 2 couldn't be found");
        return;
    }

    // console.log(">> compare paths");

    let part1Path = part1.getPath();
    let part2Path = part2.getPath();
    let dir = comparePaths(part1Path,part2Path);
    if(dir == 0) dir = (part1Si - part2Si);
    // console.log(part1Path,part2Path,dir);
    if(dir > 0){
        let tmp = part2;
        part2 = part1;
        part1 = tmp;

        let tmp2 = part2Si;
        part2Si = part1Si;
        part1Si = tmp2;
    }
    
    
    // r.setStart(part1.getNode(),part1Si);
    // r.setEnd(part2.getNode(),part2Si);
    // console.log(r.collapsed,r.compareBoundaryPoints(r.START_TO_START,));

    // ar.push({
    //     end:false,
    //     start:true,
    //     x:30,
    //     y:30,
    //     // h:cursor.ch,
    //     h:500,
    //     w:500
    // });

    // const editorRect = note.getEditor().getBoundingClientRect();

    // -- METHOD 1
    // let rects = r.getClientRects();
    // let existing = new Set<string>();
    // // console.clear();
    // for(const r of rects){
    //     let x = Math.floor(r.x);
    //     let y = Math.floor(r.y);
    //     // console.log(x,y);
    //     let item = x + "_" + y;
    //     if(existing.has(item)) continue;
    //     existing.add(item);
    //     ar.push({
    //         start:false,
    //         end:false,
    //         // x:x - editorRect.x + (Math.random()-0.5) * 4,
    //         // y:y - editorRect.y + (Math.random()-0.5) * 4,
    //         x:x + scrollX,
    //         y:y + scrollY,
    //         w:r.width,
    //         h:r.height
    //     });
    // }

    // -- METHOD 1.1 (TreeWalker)
    
    // let part1Node = part1.getNode();
    // let part2Node = part2.getNode();
    // let nodes = getTextNodesBetween(part1Node,part2Node) ?? [];
    // nodes.shift();
    // console.log("----",nodes.length,"-",part1Si,part2Si);

    // for(const node of nodes){
    //     let startOffset = 0;
    //     let endOffset = node.textContent?.length ?? 0;

    //     if(node == part1Node) startOffset = part1Si;
    //     if(node == part2Node) endOffset = part2Si;

    //     // create tiny range
    //     let r = document.createRange();
    //     r.setStart(node,startOffset);
    //     r.setEnd(node,endOffset);

    //     // collect
    //     let rects = r.getClientRects();
    //     for(const re of rects){
    //         ar.push({
    //             start:false,
    //             end:false,
    //             x:re.x + scrollX,
    //             y:re.y + scrollY,
    //             w:re.width,
    //             h:re.height
    //         });
    //     }
    // }

    // -- METHOD 1.2 (TreeWalker2)

    // console.log(">> method 1.2");

    let rects = getSelectionRects({
        part:part1,
        si:part1Si
    },{
        part:part2,
        si:part2Si
    });
    // console.log(rects);
    for(const r of rects){
        ar.push({
            end:false,
            start:false,
            w:r.w,
            h:r.h,
            x:r.x + props.note.scrollX,
            y:r.y + props.note.scrollY
            // x:r.x + (editorCont.value?.scrollLeft ?? 0),
            // y:r.y + (editorCont.value?.scrollTop ?? 0)
            // y:r.y + window.sy
        });
    }

    ////////////

    // // -- METHOD 2
    // let startPart = cursor.startPart;
    // let endPart = cursor.part as B_TextPart;
    // let endSi = cursor.si;

    // let spot = startPart;
    // // console.clear();
    // while(spot){
    //     if(spot == endPart) break;
        
    //     let rects = spot.span?.getClientRects();
    //     let existing = new Set<string>();
    //     if(rects) for(const r of rects){
    //         let x = Math.floor(r.x);
    //         let y = Math.floor(r.y);
    //         // console.log(x,y);
    //         let item = x + "_" + y;
    //         if(existing.has(item)) continue;
    //         existing.add(item);
    //         ar.push({
    //             start:false,
    //             end:false,
    //             x:x - editorRect.x,// + (Math.random()-0.5) * 4,
    //             y:y - editorRect.y,// + (Math.random()-0.5) * 4,
    //             w:r.width,
    //             h:r.height
    //         });
    //     }
        
    //     spot = cursor.findNextPart(1,undefined,spot) as B_TextPart;
    // }

    // -- METHOD 2.5

    // // ar.push({
    // //     start:false,
    // //     end:false,

    // // });

    for(const s of cursor.selParts){
        s.selected = false;
    }
    cursor.selParts.clear();

    // let spot = startPart;
    // let iter = 0;
    // while(spot){
    //     if(spot == endPart) break;

    //     spot.selected = true;
    //     cursor.selParts.add(spot);

    //     spot = cursor.findNextPart(1,undefined,spot) as B_TextPart;
    //     iter++;
    //     // cursor.end();
    // }
    // console.log("ITER:",iter);

    // -- METHOD 2.6

    // let endBlock = endPart.getBlock();

    // let loop = (b:Block<any>)=>{
    //     if(b instanceof B_Text){
    //         for(const c of b.parts){
    //             c.selected = true;
    //             cursor.selParts.add(c);
    //             if(c == endPart) return true;
    //         }
    //     }
    //     else{
    //         let children = b.getChildren();
    //         for(const c of children){
    //             let res = loop(c);
    //             if(res === true) return true;
    //         }
    //     }
    // };
    // let spot = startPart.getBlock();
    // while(spot){        
    //     let res = loop(spot);
    //     if(res) break;
        
    //     let next = spot.getNext();
    //     if(!next) next = spot.parent as Block<any>;
    //     if(next == spot) break;

    //     if(spot == endBlock) break;

    //     spot = next;
    // }

    ///////

    // ar.push({
    //     start:false,
    //     end:false,
    //     x:
    // });

    // -- METHOD 3

    // let run = (first:()=>void,second:()=>void)=>{
    //     first();
    //     let x = cursor.cx;
    //     let y = cursor.cy;
    //     second();
    //     let x2 = cursor.cx;
    //     let y2 = cursor.cy;
    //     let w = x2 - x;
    //     let h = cursor.ch;

    //     if(w < 0){
    //         let tmp = x2;
    //         x2 = x;
    //         x = tmp;
    //         w = -w;
    //     }

    //     ar.push({
    //         start:false,
    //         end:false,
    //         // x:x - editorRect.x,
    //         // y:y - editorRect.y,
    //         x:x + scrollX,
    //         y:y + scrollY,
    //         w:w,
    //         h:h
    //     });
    // };
    
    // let startY = 0;
    // let endY = startY;

    // run(()=>{
    //     cursor.gotoPart(endPart,endSi);
    //     endY = cursor.cy;
        
    //     cursor.gotoPart(startPart,cursor.startSi);
    //     startY = cursor.cy;
    // },()=>{
    //     if(endY != startY) cursor.end();
    //     else{
    //         cursor.gotoPart(endPart,endSi);
    //     }
    // });

    // if(endY == startY){
    //     newSel.value = ar;
    //     return;
    // }

    // let part1 = cursor.part as B_TextPart;
    // let si1 = cursor.si;

    // // run(()=>{
    // //     cursor.gotoPart(endPart,endSi);
    // //     endY = cursor.cy;
    // // },()=>{
    // //     cursor.home();
    // // });

    // // cursor.gotoPart(part1,si1);
    // // 

    // let y2 = startY;
    // let max = 100;
    // let dir = 1;
    // while(y2 != endY){
    //     max--;
    //     if(max < 0){
    //         console.error("max iter for calc sel lines reached");
    //         break;
    //     }
    //     run(()=>{
    //         cursor.moveBy(dir);
    //         if(cursor.cy == y2){
    //             max = -1;
    //             // if(dir == -1){
    //             //     console.warn("--- doubled");
    //             //     max = -1;
    //             // }
    //             // else{
    //             //     dir = -1;
    //             //     cursor.moveBy(-2);
    //             // }
    //             return;
    //         }
    //         y2 = cursor.cy;
    //     },()=>{
    //         // cursor.end();
    //         if(y2 != endY){
    //             if(dir == 1) cursor.end();
    //             else cursor.home();
    //         }
    //         else{
    //             cursor.gotoPart(endPart,endSi);
    //         }
    //     });
    // }

    // ///////

    // cursor.moveBy(1);
    // cursor
    
    // let r1 = document.createRange();
    // r1.setStart(startPart.getNode(),cursor.startSi);
    // r1.setEnd();

    // console.log(ar.length);
    
    // return ar;
    newSel.value = ar;
    drawSel();
}

function onSelect(e:Event){
    // let sel = getSelection();
    // if(!sel) return;
    // console.log("sel changed",sel?.toString(),sel.anchorNode,sel.anchorOffset,sel.focusNode,sel.focusOffset);
}

(window as any).compNewSel = compNewSel;
(window as any).drawSel = drawSel;
(window as any).clearSel = clearSel;

function getRightClickDD(x:number,y:number):DropdownCont{
    return {
        x,y,
        list:()=>{
            return [
                {
                    label:"Option 1",
                    icon:"public"
                },
                {
                    label:"Option 2",
                    icon:"deployed_code_update",
                    // sub:()=>{
                    //     let d = getRightClickDD(x,y);
                    //     delete d.x;
                    //     delete d.y;
                    //     return d;
                    // }
                },
                {
                    label:"Option 3",
                    icon:"event_list",
                    sub:{
                        list:()=>[
                            {
                                label:"New Option 1",
                            },
                            {
                                label:"New Option 2"
                            }
                        ]
                    }
                }
            ];
        }
    }
};

function onContext(e:MouseEvent){
    return;
    // e.stopImmediatePropagation();
    // e.stopPropagation();
    gs.contextMenu = getRightClickDD(e.clientX,e.clientY);
}

function onContextDummy(){

}

const editorCont = useTemplateRef("editor-cont");

</script>

<template>
    <div ref="editor-cont" :class="['test-editor','note-'+note.noteId]" @contextmenu.prevent="onContextDummy" @mouseup="onUp" @mousemove="onMove" @mousedown="onDown">
        <!-- <div><Icon icon="circle" :fill="true" v-show="!note.saved"></Icon> Test Editor -- {{ note.noteId }} -- {{ cursor.note?.noteId }}</div> -->
        <!-- <div>{{ note.ws?.getName() ?? '(No workspace)' }} -- {{ note.path }}</div> -->
        <!-- <div id="measurer" style="visibility: hidden; position: absolute; white-space: nowrap;"></div> -->
        <!-- <Dropdown :dd="dd"></Dropdown> -->
        <br>
        <div id="measurer" style="position: absolute; white-space: nowrap;"></div>
        <br><br>
        <div ref="editor" :class="['editor','editor-'+note.noteId]">
            <!-- <SelRange v-for="r in newSel" :data="r" :key="r.x+'-'+r.y"></SelRange> -->
            <!-- <SelRange v-for="r in note.cursor.selRanges" :data="r"></SelRange> -->
            <!-- <FakeCursor :c="note.cursor"></FakeCursor> -->

            <!-- for debugging -->
            <div v-for="p in gs.testPoints" v-if="cursor.note?.noteId == note.noteId">
                <div v-if="p.w == undefined && p.h == undefined" class="test-point" :style="{left:`${p.x}px`,top:`${p.y}px`}"></div>
                <div v-else class="test-point" :style="{left:`${p.x}px`,top:`${p.y}px`,width:`${p.w}px`,height:`${p.h}px`,backgroundColor:p.color!}"></div>
            </div>
            <Cursor2 v-show="cursor.note?.noteId == note.noteId" :c="cursor" :color></Cursor2>

            <!-- <DynamicScroller :items="list" :min-item-size="50" class="scroller" key-field="bid">
                <template v-slot="{item,index,active}">
                    <DynamicScrollerItem
                        :item
                        :active
                        :size-dependencies="[item]"
                        :data-index="index"
                        :key="item.bid">

                        <component :is="item.comp" :b="item" :key="item.bid"></component>

                    </DynamicScrollerItem>
                </template>
            </DynamicScroller> -->
            
            <component v-for="line in list" :is="line.comp" :b="line" :key="line.bid"></component>
            <!-- <component v-for="line in list.slice(note.chunkS,note.chunkE)" :is="line.comp" :b="line" :key="line.bid"></component> -->
        </div>
        
        <br>
        <!-- <div> -->
            <!-- <input type="text" class="note-main-inp" ref="main-inp" @focus="onFocus2" @input="onAfterInput" @beforeinput="onInput" @compositionupdate="oncomp" @keydown="onKeydown" autocapitalize="off" autocorrect="off" spellcheck="false"> -->
        <!-- </div> -->

        <!-- <HistoryPanel :hist="props.note.hist"></HistoryPanel> -->
    </div>
    <!-- <br> -->
    <!-- <div class="other"> -->
        <!-- <div>Other</div> -->
        <!-- <component v-for="part in (list[0] as B_Text).parts" :is="part.inp" :b="part"></component> -->
        <!-- <input v-for="inp in selReg.inps" v-model="inp.value"> -->
    <!-- </div> -->
</template>

<style scoped>

.test-point{
    width:10px;
    height:10px;
    background-color:lime;
    position:absolute;
}

.editor{    
    position:relative;
    max-width:600px; /* main max width for text editor */
    margin:0px auto; /* so that it's centered (even though scrollbars go to the edges to make room for other things) */
}

.test-editor{
    width:100%;
    height:100%;
    min-height:300px;
    padding:20px;
    border-radius:10px;
    margin-bottom:0px;
    margin-top:20px;

    margin:0px auto;

    overflow:scroll;
    /* overflow-x:hidden; */

    /* extra spacing so the bottom isn't so close */
    padding-bottom:200px;
}
.other{
    margin:200px;
    margin-top:0px;
    border:solid 1px var(--border-card);
    min-width:500px;
    min-height:300px;
    background-color:var(--bg-card);
    padding:20px;
    border-radius:10px;
}

.test-editor ::selection{
    background-color:transparent;
}

</style>
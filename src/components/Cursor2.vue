<script setup lang="ts">
import { joinPath, resolvePath } from '@/file_system';
import { useGlobalStore } from '@/stores/global';
import { getHex } from '@/themes/color_util';
import { B_Image, B_Text, B_TextPart, blinkCursor, Block, cursor, Cursor2, IndentType, shiftKey, TB_Text, wait, zws } from '@/util';
import { computed, ref, useTemplateRef, type HTMLAttributes } from 'vue';

const props = defineProps<{
    c:Cursor2;
    color?:string;
}>();

// let mainInp = useTemplateRef("main-inp");

function onInput(e:Event){
    // let ev = e as InputEvent;
    // console.log("on input",e);
    // insertText, insertCompositionText
    // console.log("inp",ev.data,ev.inputType);
    // if(!ev.data){
        
    //     return;
    // }
    // let elm = (e.target as HTMLElement);
    // let sel = getSelection();
    // if(!sel) return;
    // let startNode = sel.focusNode;
    // let startOffset = sel.focusOffset;
    // let pos = sel.focusOffset;
    // lastVal = lastVal.substring(0,pos)+ev.data+lastVal.substring(pos);
    // editor.value!.innerHTML = lastVal;
    // sel.setPosition(startNode,startOffset);
    // return false;
}
async function onKeydown(e:KeyboardEvent){
    // console.log("on key down",e);
}
function oncomp(e:CompositionEvent){
    // console.log("on comp",e.data,e.type);
}
async function onAfterInput(e:Event){
    let ev = e as InputEvent;

    // console.log("on inp",ev.data,ev.inputType);

    // console.log("something",ev.data,ev.inputType);

    if(ev.data){
        if(ev.inputType == "insertText"){ // also insertCompositionText, insertFromPaste
            // :: V6 - (where text is actually added)
            // note.cursor.add(ev.data);
            await props.c.add(ev.data);
        }
        else if(ev.inputType == "insertFromPaste"){
            // note.cursor.add(ev.data);
            await props.c.add(ev.data);
        }
    }

    // clear
    (e.target as HTMLInputElement).value = "";
    props.c.inpText = "";
    
    // console.log(ev.target);
    // let sel = getSelection();
    // if(!sel) return;
    // let startNode = sel.focusNode;
    // let startOffset = sel.focusOffset;
    // let elm = (ev.target as HTMLElement);
    // elm.innerHTML = lastVal;
    // sel.setPosition(startNode,startOffset);
}

let blurTimer:number = -1;
const hideCursor = ref(false);
function onBlur(e:FocusEvent){
    props.c.focused = false;
    blurTimer = setTimeout(()=>{
        hideCursor.value = true;
    },500);
}
function onFocus2(e:FocusEvent){
    hideCursor.value = false;
    props.c.focused = true;
    if(blurTimer != -1) clearTimeout(blurTimer);
    // console.log("focus2");
    // setTimeout(()=>{
    //     let sel = getSelection()!;
    //     console.log(sel.rangeCount,sel.getRangeAt(0),sel.anchorNode,sel.focusNode);
    // },50);
}
// opacity:blinkCursor?'1':'0'

async function onPaste(e:Event,noFormatting=false){
    e.preventDefault();
    noFormatting = shiftKey;
    let n = props.c.note;
    if(!n) return;

    let items = await navigator.clipboard.read();
    console.log("all items",items,items.map(v=>v.types));
    for(const item of items){
        console.log(item.types,item.presentationStyle);
        let list = [...item.types];

        let imgType = list.find(v=>v.startsWith("image/"));
        if(imgType){
            // paste in image...
            // let par = props.c.part?.getRootBlock();
            let par = props.c.part?.getBlock();
            if(!par) return;
            let b = new B_Image(par.parent);

            let img = await item.getType(imgType);
            // let url = URL.createObjectURL(img);
            // b.url = url;
            // ^^^ - old image url

            // // vvv - do the actual adding and loading after we've parsed the url's and stuff... maybe? -- actually nah i'll have a loading thing so it's instant
            // par.addAfterThis(b);
            // let ind = par.parent!.getChildIndex(b as Block<any>);
            // b = par.parent!.getChildren()[ind] as unknown as B_Image;
            // console.log(ind,b);

            // setTimeout(async ()=>{
                // the actual file upload...
                let d = new Date();
                let imgName = `image_${d.getFullYear()}_${d.getMonth()}_${d.getDate()}_${d.getMilliseconds()}.png`; // <-- TODO: doesn't accout for doubles at the moment if an image with the same name in the folder yet
                if(list.includes("text/plain")){
                    const pathBlob = await item.getType("text/plain");
                    let data = await pathBlob.arrayBuffer();
                    let path = new TextDecoder().decode(data);
                    const [rootPath,name] = resolvePath(path);
                    imgName = name;
                }
                const gs = useGlobalStore();
                if(gs.ws){
                    const ws = gs.ws;

                    let [curPath,curFileName] = resolvePath(props.c.note?.path ?? "");
                    // let finalPath = joinPath(curPath,"images",imgName);
                    let finalPath = joinPath("images",imgName); // <-- it's relative now not absolute
                    let absFinalPath = joinPath(curPath,"images",imgName); // <-- abs for where to save the file
                    await ws.writeFile(absFinalPath,new Uint8Array(await img.arrayBuffer()));
                    
                    props.c.updateExplorerFiles();

                    b.url = finalPath;
                    console.log("final path",finalPath,absFinalPath);
                }
            // },0);

            // vvv - do the actual adding and loading after we've parsed the url's and stuff... maybe? -- actually nah i'll have a loading thing so it's instant
            par.addAfterThis(b);
            b.initCaption();

            if(par && par.isReplaceable()) par.removeSelf(); // <-- remove first blank line when pasting image if you can

            // b.initCaption().focusStart();
            b.focusFirstPart();

            // props.c.part?.getBlock()?.removeSelf();
            return;
        }

        let noFormatText = async ()=>{
            let textType = list.includes("text/plain") ? "text/plain" : list.find(v=>v.startsWith("text/"));
            if(textType){
                let txtBlob = await item.getType(textType);
                if(txtBlob){
                    let text = await txtBlob.text();

                    await props.c.add(text,true);

                    // vvv - eventually maybe just pasting with youtube link and it adds?
                    let videoM = text.match(/^.+\?v=(?<id>\S{11})\&\S*$/); 
                    if(videoM){
                        let id = videoM.groups?.id;
                        if(id){
                            await wait(0);
                            props.c.addYouTubeVideo(id);
                            return;
                        }
                    }
                }
            }
        };
        
        if(!noFormatting){
            let htmlType = list.find(v=>v.endsWith("html"));
            if(htmlType){
                let htmlBlob = await item.getType(htmlType);
                // let htmlBlob = await item.getType("text/plain"); // <-- debug for testing iframe security
                if(htmlBlob){
                    // paste html formatted...
                    let text = await htmlBlob.text();

                    // await props.c.add(text,true);

                    // create iframe
                    const frame = document.createElement("iframe");
                    frame.className = "paste-frame";
                    frame.style.display = "none";
                    frame.srcdoc = text;
                    document.body.insertBefore(frame,document.body.firstChild);

                    let res = await new Promise<boolean>(resolve=>{
                        frame.onload = ()=>{
                            resolve(true);
                        }
                        frame.onerror = ()=>{ // <-- not sure if this is entirely correct
                            resolve(false);
                        };
                    });
                    if(!res || !frame.contentDocument) return;

                    props.c.startHA("paste-text");

                    let startBlock = cursor.getCurBlock();

                    let run = async (el:HTMLElement)=>{
                        // const parentMap = new WeakMap<HTMLElement,HTMLElement[]>();
                        const map = new Map<HTMLElement,Block<any>>();
                        const map2 = new Map<Block<any>,Block<any>[]>();

                        let spans = el.querySelectorAll("span");

                        let getFormatting = (c:HTMLElement)=>{
                            // let d:Partial<CSSStyleDeclaration> = {};

                            // let spot = c as HTMLElement|null;
                            // while(spot){
                            //     spot.style
                                
                            //     spot = spot.parentElement;
                            // }
                                
                            // return d;

                            return c.style;
                        };

                        for(const s of spans){
                            // console.log(":::: TEXT CONTENT:",`[${s.textContent}]`,s.textContent.length);
                            if(s.textContent?.length == 0 || s.textContent == zws){
                                // if(s.parentElement?.children.length == 1) s.textContent = zws;
                                // else continue; // <-- let's just strip out all empty lines? -- update: only if there are others to keep the line intact
                                continue;
                            }
                            // if(s.textContent.length == 0){
                            //     s.textContent = zws;
                            // }
                            
                            let par = s.parentElement;
                            if(!par) continue;

                            // get formatting
                            const style = getFormatting(s);

                            // let existing = parentMap.get(par);
                            // if(!existing){
                            //     existing = [];
                            //     parentMap.set(par,existing);
                            // }
                            // existing.push(s);

                            // find parent

                            let parB = map.get(par);
                            if(!parB){
                                let b = new B_Text(n);
                                parB = b;
                                map.set(par,b);

                                let path:HTMLElement[] = [];
                                let spot = s.parentElement;
                                let indents = 0;
                                while(spot){
                                    if(spot.tagName == "LI"){
                                        indents++;
                                        let marginLeft = +spot.style.marginLeft.replace(/[^0-9]/g,"") || 0;
                                        if(marginLeft > 0) indents += Math.ceil(marginLeft/25);
                                    }
                                    
                                    path.push(spot);
                                    spot = spot.parentElement;
                                }

                                // b.indent = indents;
                                b.indentData.type = IndentType.bullet;
                                b.indentBy(indents);
                            }

                            let tb = new TB_Text(parB,zws);
                            // tb.setText(s.textContent || zws);
                            tb.setText(s.textContent??"");

                            let f = tb.format;
                            f.color = style.color || "#000";
                            if(!f.color.startsWith("#")) f.color = getHex(f.color);
                            // if(["#000","#000000","rgb(0,0,0)"].includes(f.color.trim().replace(/\s/g,""))) f.color = "#fff";
                            f.bold = (style.fontWeight != "" && (style.fontWeight != "normal" || +style.fontWeight > 400));
                            f.highlight = (style.backgroundColor != "" && style.backgroundColor != "transparent");
                            f.italic = (style.fontStyle != "" && style.fontStyle != "normal");
                            f.strikethrough = (style.textDecoration != "" && style.textDecoration.includes("line-through"));
                            f.underline = (style.textDecoration != "" && style.textDecoration.includes("underline"));
                            
                            // parB.addChild(tb);
                            let list = map2.get(parB);
                            if(!list){
                                list = [];
                                map2.set(parB,list);
                            }
                            list.push(tb);


                            // 


                        }

                        let multiLine = false;
                        let afterCurPart:B_TextPart[] = [];

                        if(map.size > 1) multiLine = true; // if pasting multiple lines
                        else if([...map.values()].some(v=>!(v instanceof B_Text))) multiLine = true; // if pasting something including say an image, even if it's just one image (inside of text)

                        // build blocks/parts
                        let prev:Block<any>|undefined = undefined;
                        let i = 0;
                        for(const [par,b] of map){
                            b.parent = n;
                            // if(b.isEmptyAndRemovable()){
                            //     // i++;
                            //     continue;
                            // }
                            let list = map2.get(b);
                            if(!list){
                                console.error("NO LIST",i);
                                i++;
                                continue;
                            }

                            if(!multiLine && i == 0 && b instanceof B_Text){
                                let curBlock = cursor.getCurBlock();
                                if(cursor.part && curBlock && curBlock instanceof B_Text){

                                    cursor.part.splitSelfAt(cursor.si);

                                    let hereInd = curBlock.getChildIndex(cursor.part);
                                    let children = curBlock.getChildren();
                                    let parChildrenLen = children.length;
                                    if(hereInd != -1) for(let i = hereInd+1; i < parChildrenLen; i++){
                                        let c = children[i];
                                        afterCurPart.push(c);
                                    }
                                    
                                    // cursor.part.addAfterThis(...list);
                                    for(const c of (list as B_TextPart[])){
                                        c.parent = curBlock;
                                        if(cursor.si == 0) curBlock.addBefore(cursor.part,c);
                                        else curBlock.addAfter(cursor.part,c);
                                        cursor.gotoPart(c,c.len);
                                    }
                                    // for(const c of (b.getChildren() as Block<any>[])){
                                    // for(const c of list){
                                    //     c.moveTo(curBlock,b.getChildrenLength());
                                    // }

                                    // cleanup...
                                    if(curBlock.cleanupChildren()){
                                        let last = curBlock.getLastChild();
                                        if(last) cursor.gotoPart(last,last.len);
                                    }
                                    else{
                                        wait(0).then(()=>cursor.moveToCursor());
                                    }
                                    // 

                                    i++;
                                    continue;
                                }
                            }
                            
                            if(!prev){                                
                                let curBlock = cursor.getCurBlock();
                                let parB = curBlock?.parent ?? n;
                                let ind = curBlock ? parB.getChildIndex(curBlock) : -1;
                                b.parent = parB;
                                parB.addChildAtIndex(ind,b);
                                // b.moveTo(parB,ind+1); <-- to fix issue when pasting, works but not after undo/redo
                            }
                            
                            //     if(cursor.part && curBlock){
                                //         cursor.part.addAfterThis();
                                //         for(const c of (b.getChildren() as Block<any>[])){
                                    //             c.moveTo(curBlock);
                                    //         }
                                    //     }
                                    //     else parB.addChildAtIndex(ind,b);
                                    // }
                                    // else prev.addAfterThis(b);
                            else{
                                b.parent = prev.parent;
                                prev.addAfterThis(b);
                            }

                            for(const c of list){
                                c.parent = b; // <-- just in case
                            }
                            b.addChild(...list);

                            b.cleanupChildren();

                            if(b instanceof B_Text){
                                let last = b.getLastChild();
                                if(last) cursor.gotoPart(last,last.len);
                            }
                            
                            prev = b;

                            i++;
                        }

                        if(multiLine) if(afterCurPart.length > 0){
                            let curBlock = cursor.getCurBlock();
                            // let line = await cursor.makeLineBelow();
                            let line = new B_Text(curBlock?.parent);
                            console.warn("-----new parent",curBlock,curBlock?.parent);
                            curBlock?.addAfterThis(line);
                            if(line){
                                for(const c of afterCurPart){
                                    c.moveTo(line);
                                }
                                line.cleanupChildren();
                            }
                            else if(curBlock){
                                for(const c of afterCurPart){
                                    c.moveTo(curBlock);
                                }
                                curBlock.cleanupChildren();
                            }
                            else{
                                console.error("NOT GOOD! lost some parts");
                            }
                        }

                        if(startBlock && startBlock.isReplaceable()) startBlock.removeSelf(); // <-- remove the first line we pasted into if it's effectively empty (replaceable)
                    };
                    await run(frame.contentDocument.body);

                    cursor.moveToCursor();

                    frame.remove();
                    
                    // 

                    return;
                }
            }
        }

        // try to paste no format text if nothing else runs first
        noFormatText();
        
        // list.shift();
        // for(const type of list){
        //     let b = await item.getType(type);
        //     let url = URL.createObjectURL(b);
        //     open(url);
        // }
    }
}

</script>

<template>
    <div :visible="!hideCursor" class="fake-cursor" :style="{backgroundColor:color,left:`${props.c.x.value}px`,top:`${props.c.y.value}px`,height:`${props.c.fontSize.value}`}" :italic="(props.c.part instanceof TB_Text) ? props.c.part.format.italic : false" :blink="blinkCursor">
        <input type="text" class="note-main-inp" ref="main-inp" @focus="onFocus2" @blur="onBlur" @input="onAfterInput" @beforeinput="onInput" @compositionupdate="oncomp" @keydown="onKeydown" @paste="onPaste" autocapitalize="off" autocorrect="off" spellcheck="false" v-model="props.c.inpText">
    </div>
</template>

<style scoped>

.fake-cursor[visible="false"]{
    opacity:0 !important;
}
.fake-cursor{
    /* background-color:red; */
    background-color:var(--color-accent);
    /* background-color:blue !important; */
    width:2px;
    height:100%;
    min-height:10px;
    position:absolute;
    top:0px;
    left:0px;
    translate:-50% 0px;
    z-index:2;
    pointer-events:none;
    opacity:0;

    /* the main animation for the caret */
    transition:all 0.1s cubic-bezier(0.075, 0.82, 0.165, 1), opacity 0.075s linear;
}
.fake-cursor[blink="true"]{
    opacity:1;
}
.fake-cursor.disable-anim{
    transition:none !important;
}
.fake-cursor.sel-hide{
    /* opacity:0 !important; */
}

.fake-cursor[italic="true"]{
    transform:skewX(-10deg);
}

.note-main-inp{
    position:absolute;
    /* top:100%; */
    /* top:50%; */
    top:0px;
    left:0px;
    width:0px;
    opacity:0;
}

/* testing with animated cursor */

/* .fake-cursor {
    background-color:transparent !important;
    background: linear-gradient(270deg, #2cc49d, #1577a6) !important;
    background-size: 400% 400%;

    -webkit-animation: AnimationName 4s ease infinite;
    -moz-animation: AnimationName 4s ease infinite;
    animation: AnimationName 4s ease infinite;
}

@-webkit-keyframes AnimationName {
    0%{background-position:0% 50%}
    50%{background-position:100% 50%}
    100%{background-position:0% 50%}
}
@-moz-keyframes AnimationName {
    0%{background-position:0% 50%}
    50%{background-position:100% 50%}
    100%{background-position:0% 50%}
}
@keyframes AnimationName {
    0%{background-position:0% 50%}
    50%{background-position:100% 50%}
    100%{background-position:0% 50%}
} */

</style>
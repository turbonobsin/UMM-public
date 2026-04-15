/**
 * global vs local as global being timestamped so wherever you are it checks to see if there's a global one more recent than the last local one and undoes that instead. probably same logic for redo, most recent one since last redoable
 * 
 * HistActions (common except for id?) that hold an array of HistOps
 * - some actions are delayable like typing which hold a timer since last submit and if a new one comes in and the timer is still under the threshold, it's action list gets merged into the current holder, if a different kind of action comes in it submits and moves on, if the same one (typing) keeps coming in and then it hits the threshold it gets submitted and then starts a new one
 *   - also if nothing happens and the timer ends then it gets submitted
 * 
 * - HistOps are common actions like replace text, remove text, delete part, delete block, rename file, etc.
 *   - all history actions like adding text, formatting text, etc. will use combinations of these ops to make one solid piece in the history list as one item
 * 
 * - probably the best thing is to use the accumulation method instead of explicit before save and after save for actions but it will at least need a deduplicator for HistOps with some kind of equals() method so it doesn't add two of the same action, which could happen when formatting text wit coalescing getting duplicated or just stripping out stray actions that actually result to no change
 * 
 * -- this system while probably possible, it's really complicated and very tricky to just get right. I think i've come up with a new method:
 */

/**
 * (New Method)
 * 
 * mini full states per block/part, always hold the previous full state of each block/part, and keep track of the order and what kind of change (modify, create, remove) as well as the state after that of blocks for a particular action
 * - same timer and pushback/delay system as the previous one if you have the same action (type) happening in a row and then when stopping it catches up, and introducing a new one forces the previous to finish and the next to start
 * - when it finishes saving an action (with all these changes accumulated in it), it stores the previous copy from the previous map of all blocks changed from this process in it's own mini previous map, and then the previous map of the hist gets updated to the current state (of the blocks changed)
 * - (**when storing with the changes the state is AFTER the action happens**)
 * 
 * - now, when undoing, we start at the end of the changes list and if it was a creation, delete it, if it was a modification then restore that block to the saved state there, if it was a deletion, then create it and restore that block with the state saved, go all the way back and then finish with the prestate map on this action (there will be slight duplication at the start so to make it better you could skip all first occurances of a block found when undoing -- bc there can be multiple of the same block reffered to in a list if it changes multiple times at different points)
 * 
 * - now, when redoing, we skip the prestate and iter through the changes list in forward order
 *  - if a change is modify, then apply the state stored on that item to that block
 *  - if a change if create, then create it and apply the state stored (create will need to know parent bid and where it insert)
 *  - if a change if delete, then delete it
 * - by the time it's at the end, it should be fully up to date
 * 
 * 
 * These changes are every time the block/part is modified they get pushed into the list of changes of the current running action
 * 
 * if you press ctrl+z or start any different action it will instantly end any waiting to accumulate actions to force them to finish on time
 */

import { markRaw, reactive, shallowReactive } from "vue";
import { B_TextPart, cursor, type Block, type blockReg, type Note, type ParseContext } from "./util";
import { getBaseSerializeCtx, wait2 } from "./util2";
import type { CommonSerializedData, CreateHistChange, HistChange, RemoveHistChange } from "./types/core_types";
import type { RemoteWorkspace } from "./file_system";
import { sockEmit, useNetworkStore } from "./stores/network";

export class Hist{
    constructor(note:Note){
        this.note = note;
        this.preStates = new Map();
        setTimeout(()=>{
            this.run();
        },0);
    }
    note:Note;
    started = false; // if the note has inited past the initial state yet
    running = false; // if it's running actively while undoing/redoing, then you can't add to actions
    // canReceive = false; // change this just when applyAction() so we don't get duplicates; this determines whether doing an action will add to the history action list or not

    accumulate = false; // change this for applyAction() to accumulate every change into one history action

    dontAdd = false;
    dontStartAction = false;

    opti = {
        createRemoveDuplicates:true
    };
    
    canAddToActions(){
        if(this.dontStartAction) return false;
        if(this.dontAdd) return false;
        if(!this.started) return false;
        if(this.running) return false;
        return true;
        // return this.canReceive;
        // return this.accumulate;
    }

    /**
     * A map of the serialized states of all blocks in the note
     */
    preStates:Map<number,CommonSerializedData>;

    async savePreStates(){
        for(const [bid,b] of this.note.blockMap){
            let ctx = getBaseSerializeCtx();
            this.preStates.set(bid,await b.serializeBase(ctx));
        }
        console.warn(">> saved preStates to Hist for note",this.note.noteId);
    }

    actions:HistAction[] = shallowReactive([]);
    static globalActions:HistAction[] = shallowReactive([]);

    spot = -1;
    static globalSpot = -1;

    async undo(){
        if(this.active) this.finish(); // when pressing ctrl+z, instantly finish the current to make sure it's state is saved before going back
        
        if(this.spot < 0){
            console.warn("can't undo");
            return;
        }
        this.running = true;
        cursor.dontRefillEmpties = true;
        let a = this.actions[this.spot];
        this.spot--;
        // await a.undo();
        await a.undoredo("undo");
        this.running = false;
        cursor.dontRefillEmpties = false;
    }
    async redo(){
        if(this.spot >= this.actions.length-1){
            console.warn("can't redo");
            return;
        }
        this.running = true;
        cursor.dontRefillEmpties = true;
        this.spot++;
        let a = this.actions[this.spot];
        // await a.redo();
        await a.undoredo("redo");
        this.running = false;
        cursor.dontRefillEmpties = false;
    }

    // 

    active?:HistAction;
    start(id:string){
        if(!this.canAddToActions()) return;
        let data = haReg.get(id);
        if(this.active){
            if(data?.mergable){
                if(id == this.active.id) return; // keep using the current one until it finishes
            }
            this.finish(); // finish the active one
        }

        console.warn(":: start HA: ",id);
        
        let ha = new HistAction(this,id);
        this.active = ha;
        this.accumulate = true; // <-- hmm maybe this should just be a getter whether active is defined or not

        this.note.applyAction("finish-ha");

        return ha;
    }
    private finish(){
        if(!this.active) return;
        this.active.finish();
        let a = this.active;

        if(a.changes.length > 0){
            this.spot++;
            this.actions.splice(this.spot,0,a);
            this.actions.splice(this.spot+1,this.actions.length-(this.spot)); // <-- hmm idk
        }

        this.active = undefined;
        this.accumulate = false;
        console.warn(">> finish HA: ",a.id);

        if(cursor.note?.noteId == this.note.noteId) cursor.moveToCursor(); // maybe for when adding new lines
    }

    run(){
        requestAnimationFrame(()=>{
            this.run();
        });

        if(this.active){
            let a = this.active;
            let data = a.getConfigData();

            let dif = Date.now() - a.timestamp;
            if(dif > data.maxWaitTime){
                this.finish();
            }
        }
    }
    
    // 
}

const tmpChildren = new Map<number,Set<CreateHistChange|RemoveHistChange>>();

export type HistChangeMode = "modify" | "create" | "remove" | "move";

export class HistAction{
    constructor(hist:Hist,id:string){
        this.hist = hist;
        this.id = id;
        this.timestamp = Date.now();
        this.lastChangeAdded = this.timestamp;
        this.preStates = markRaw(new Map());
        this.preLoc = this.saveLoc();
        this.preSel = this.saveSel();
    }
    hist:Hist;

    noServerCall = false;
    
    id:string;
    timestamp:number;
    lastChangeAdded:number;
    addingChange = false; // <-- if we're currently in the process of adding a change or not (it's async and could take some time)

    running = false; // if currently undoing/redoing
    finished = false; // if it's been finished, so no changes can be made it it after that
    _waitForFinishRes = ()=>{};
    waitForFinish = new Promise<void>(resolve=>this._waitForFinishRes = resolve);
    resetWaitForFinish(){
        this.waitForFinish = new Promise<void>(resolve=>this._waitForFinishRes = resolve);
    }

    private saveLoc():CursorLoc{
        let c = cursor;
        if(!c) return {bid:-1,si:0};
        return {
            bid:c.part?.bid ?? -1,
            si:c.si
        };
    }
    private saveSel():CursorSel|undefined{
        let c = cursor;
        if(!c) return;
        let t = c.tmpSel;
        if(!t.enabled || !t.startPart || !t.endPart) return;
        return {
            start:{
                bid:t.startPart.bid,
                si:t.startI
            },
            end:{
                bid:t.endPart.bid,
                si:t.endI
            },
            reverse:t.reverse
        };
    }
    private restoreLoc(loc:CursorLoc|undefined){
        let c = cursor;
        if(!c) return;
        if(!loc) return; // <-- shouldn't happen but the cursor could have been glitched when saved possibly

        let n = this.hist.note;
        let part = n.blockMap.get(loc.bid);

        if(!part || !(part instanceof B_TextPart)){
            return;
        }

        c.gotoPart(part,loc.si);
    }
    private restoreSel(sel:CursorSel|undefined){
        let c = cursor;
        if(!c) return;
        if(!sel){
            c.clearSel();
            return;
        }

        let n = this.hist.note;
        let startPart = n.blockMap.get(sel.start.bid);
        let endPart = n.blockMap.get(sel.end.bid);

        if(!startPart || !endPart || !(startPart instanceof B_TextPart) || !(endPart instanceof B_TextPart)){
            c.clearSel();
            return;
        }
        
        c.setTmpSel(
            startPart,sel.start.si,
            endPart,sel.end.si,
        );
    }
    preLoc?:CursorLoc;
    postLoc?:CursorLoc;
    preSel?:CursorSel;
    postSel?:CursorSel;

    /**
     * Stored states of all blocks mentioned in changes list from the global preState of the hist
     */
    preStates:Map<number,CommonSerializedData>;

    /**
     * Accumulated changes
     */
    changes:HistChange[] = reactive([]);

    // addChangeManual(data:HistChange){
    //     this.changes.push(data);
    // }

    canFinish(){
        if(this.finished) return false;
        if(this.addingChange) return false;
        if(this.changes.some(v=>!v.state)) return false; // they haven't all finished yet

        return true;
    }

    // timer:number = -1;
    // resetTimer(){
    //     clearTimeout(this.timer);
    // }
    // startTimer(){
    //     let time = this.getMaxWaitTime();
    //     setTimeout();
    // }

    private checkFinish(){
        if(this.canFinish()){
            this._waitForFinishRes();
        }
    }

    getConfigData(){
        let def = {
            mergable:false,
            maxWaitTime:200
        };
        let data = haReg.get(this.id);

        return {
            ...def,
            ...data
        };
    }
    
    /**
     * NOTE: beforeParent and beforeInd are REQUIRED for remove bc we need to store those pieces of information beforehand and it's gone by the point this function runs, ...right?
     */
    async _addChange(mode:HistChangeMode,b:Block<any>,beforeParentBid?:number,beforeInd?:number){
        if(this.finished) return;
        if(this.hist.running) return;
        
        if(!b.parent){
            console.error("can't save change to block that doesn't have a parent!",b.bid,b.parent);
            return;
        }

        this.addingChange = true;
        this.resetWaitForFinish();
        
        let ctx = getBaseSerializeCtx();
        if(mode == "modify"){
            let d:HistChange = {
                bid:b.bid,
                mode,
                state:await b.serializeBase(ctx)
            };
            this.changes.push(d);
        }
        else{
            if(mode == "move"){
                let d:HistChange = {
                    bid:b.bid,
                    mode,
                    state:await b.serializeBase(ctx),
                    parBid:beforeParentBid ?? b.parent.bid,
                    ind:beforeInd ?? b.parent.getChildIndex(b),
                    oldParBid:beforeParentBid ?? -1,
                    oldInd:beforeInd ?? -1
                };
                this.changes.push(d);
            }
            else{
                let d:HistChange = {
                    bid:b.bid,
                    mode,
                    state:await b.serializeBase(ctx),
                    parBid:beforeParentBid ?? b.parent.bid,
                    ind:beforeInd ?? b.parent.getChildIndex(b)
                };
                this.changes.push(d);
            }
        }

        this.addingChange = false;
        this.lastChangeAdded = Date.now();
        this.checkFinish();
    }

    async notifyServerChange(way:"undo"|"redo",change:HistChange){
        const ns = useNetworkStore();
        if(!ns.emitRealtimeEvents) return;
        if(!this.noServerCall){
            const ws = this.hist.note.ws as RemoteWorkspace;
            if(ws && ws.isRemote() && ws.meta){
                console.log(">> sent changes to server");
                await sockEmit("m_addChange",{
                    body:{
                        owner:ws.meta.owner,
                        wid:ws.meta.wid,
                        path:this.hist.note.file?.path,
                        t:Date.now(),
                        change,
                        way,
                        preStates:[...this.preStates.entries()]
                    }
                });
            }
        }
    }

    // changeQueue:Omit<HistChange,"state">[] = [];
    addChangeSync(mode:HistChangeMode,b:Block<any>,beforeParentBid?:number,beforeInd?:number){
        // // still send the action anyways to the server...
        // const ws = this.hist.note.ws as RemoteWorkspace;
        // if(ws && ws.isRemote() && ws.meta){
        //     sockEmit("m_setBlockState",{
        //         body:{
        //             owner:ws.meta.owner,
        //             wid:ws.meta.wid,
        //             path:this.hist.note.file?.path,
        //             t:Date.now(),
        //             states2:[]
        //         }
        //     });
        // }
        // // 
        
        if(this.hist.dontAdd) return;
        if(b.dontAddToHist) return;
        if(this.hist.running) return;
        // console.log(">>>>> ADD CHANGE SYNC:",mode,b.bid);
        if(!b.parent){
            console.error("can't save change to block that doesn't have a parent!",b.bid,b.parent);
            return;
        }

        if(!this.hist.active){
            this.hist.start("stray-modify");
        }

        // some optimization checks / fixes

        // remove stray modifications before create
        // if(mode == "create" || mode == "remove"){ // update: I think this works for any of them xDDD
            for(const c of [...this.changes]){
                if(c.bid == b.bid && c.mode == "modify"){
                    // if somehow we had modified a block before it was created, which happens at least when formatting bc we modify it before it's added as a child, the final state already exists on this create event, so we can discard the previous ones (not sure if we can extrapolate this to deleting too but this should work at least for create)
                    let ind = this.changes.indexOf(c);
                    if(ind != -1) this.changes.splice(ind,1);
                }
            }
        // }

        let lastOccOfThis = [...this.changes].reverse().find(v=>v.bid == b.bid);
        if(lastOccOfThis){
            if(mode == "remove" && lastOccOfThis.mode == "remove") return;
            if(mode == "modify" && lastOccOfThis.mode == "remove") return;
            if(mode == "create" && lastOccOfThis.mode == "create") return;
        }

        // vvv - in some cases like when formatting as links you need to disable this optimization
        // vvv - update: causes bug where pressing enter in middle of line that isn't on the first row and then undo redo makes it redo one row too high -- so just going to disable this for now
        let createRemoveDuplicates = false as boolean;
        if(this.hist.opti.createRemoveDuplicates && createRemoveDuplicates) if(mode == "create" || mode == "remove"){
            let other:HistChangeMode = (mode == "create" ? "remove" : "create");

            let found = false;
            for(const c of [...this.changes]){
                if(c.bid == b.bid && c.mode == other && c.parBid == b.parent.bid && c.ind == b.parent.getChildIndex(b)){
                    found = true;
                    let ind = this.changes.indexOf(c);
                    if(ind != -1){
                        let insertInd = c.ind;
                        // let parent = this.hist.note.blockMap.get(c.parBid)!;
                        for(const c2 of this.changes){
                            if("ind" in c2){
                                if(c2.ind > insertInd+1) c2.ind--;
                            }
                        }
                        // for(let j = insertInd+1; j < parent.getChildrenLength(); j++){
                        //     let c2 = this.changes[j];
                        //     if("ind" in c2){
                        //         c2.ind--;
                        //     }
                        // }
                        this.changes.splice(ind,1);
                    }
                }
            }
            if(found) return; // don't want to add this one either
        }

        // 

        this.resetWaitForFinish();

        let post = ()=>{
            // NOTIFY server of change
            this.notifyServerChange("redo",dd);
        };
        
        let ctx = getBaseSerializeCtx();
        let dd:HistChange;
        if(mode == "modify"){
            let d:HistChange = {
                bid:b.bid,
                mode,
                state:undefined as any
                // state:await b.serializeBase(ctx)
            };
            this.changes.push(d);

            b.serializeBase(ctx).then(v=>{
                d.state = v;
                this.checkFinish();
                post();
            });
            dd = d;
        }
        else{
            // let d:HistChange = {
            //     bid:b.bid,
            //     mode,
            //     state:undefined as any,//await b.serializeBase(ctx),
            //     parBid:beforeParentBid ?? b.parent.bid,
            //     ind:beforeInd ?? b.parent.getChildIndex(b)
            // };
            // this.changes.push(d);
            let d:HistChange;
            if(mode == "move"){
                d = {
                    bid:b.bid,
                    mode,
                    state:undefined as any,
                    parBid:b.parent.bid,
                    ind:b.parent.getChildIndex(b),
                    oldParBid:beforeParentBid ?? -1,
                    oldInd:beforeInd ?? -1
                };
                this.changes.push(d);
            }
            else{
                d = {
                    bid:b.bid,
                    mode,
                    state:undefined as any,
                    parBid:beforeParentBid ?? b.parent.bid,
                    ind:beforeInd ?? b.parent.getChildIndex(b)
                };
                this.changes.push(d);
            }

            b.serializeBase(ctx).then(v=>{
                d.state = v;
                this.checkFinish();
                post();
            });
            dd = d;
        }

        // this.addingChange = false;
        this.lastChangeAdded = Date.now();
        if(dd.state) post();
        
        return dd;
    }

    /**
     * Finish adding to hist list of actions
     */
    finish(){
        if(this.finished) return;
        // >> calculate all blocks affected
        let allEffected = new Set(this.changes.map(v=>v.bid));
        // let rev = [...this.changes].reverse();

        this.postLoc = this.saveLoc();
        this.postSel = this.saveSel();

        // >> store states into preStates
        for(const bid of allEffected){
            // if(rev.find(v=>v.bid == bid)?.mode == "remove") continue; // NEW
            let s = this.hist.preStates.get(bid);
            if(!s){
                // NOTE: vvv - in some cases this might be a problem but in others it alerts when it isn't actually a problem -- it will print if create a block, then start a new evt in the same frame, it didn't wait long enough or something to add it -- actually no the reason is because we just created it this round so it hadn't been logged yet
                // console.error("critical error; didn't find state in hist's preStates with this bid",bid,rev.find(v=>v.bid == bid)?.mode);
                // continue;
            }
            else this.preStates.set(bid,{...s}); // <-- hopefully a shallow clone is enough, never going to be changing deep properties, only using the object itself
        }

        // >> update the stores preStates to reflect the new values
        for(const c of this.changes){
            if(c.mode == "modify" || c.mode == "create"){
                this.hist.preStates.set(c.bid,{...c.state});
            }
            else if(c.mode == "remove"){
                this.hist.preStates.delete(c.bid);
            }
        }

        // ....optimizations....

        // clean up duplicates with preStates
        for(const c of [...this.changes]){
            if(c.mode != "modify") continue; // delete needs its own change item even if the state is exactly the same, same thing for create bc it's used for deleting in undoing
            let existing = this.preStates.get(c.bid);
            if(!existing) continue;

            let s1 = JSON.stringify(existing);
            let s2 = JSON.stringify(c.state);
            if(s1 == s2){
                let ind = this.changes.indexOf(c);
                if(ind != -1) this.changes.splice(ind,1);
            }
        }
        
        // clean up duplicate modifies
        let changes = [...this.changes];
        for(let i = 0; i < changes.length; i++){
            let c1 = changes[i];
            if(c1.mode != "modify") continue;
            let s1 = JSON.stringify(c1.state);

            for(let j = i+1; j < changes.length; j++){
                let c2 = changes[j];
                if(c2.mode != "modify") continue;
                if(c2.bid != c1.bid) continue;
                let s2 = JSON.stringify(c2.state);

                if(s1 == s2){
                    let ind = this.changes.indexOf(c2);
                    if(ind != -1) this.changes.splice(ind,1);
                }
            }
        }

        // notify the server
        // ... wait if we do it here then do we also need to in undoredo...?
        // if(!this.noServerCall && false){ // <-- disabled for now
        //     const ws = this.hist.note.ws as RemoteWorkspace;
        //     if(ws && ws.isRemote() && ws.meta){
        //         console.log(">> sent changes to server");
        //         sockEmit("m_setBlockState",{
        //             body:{
        //                 owner:ws.meta.owner,
        //                 wid:ws.meta.wid,
        //                 path:this.hist.note.file?.path,
        //                 t:Date.now(),
        //                 states2:[
        //                     ...this.changes
        //                 ]
        //             }
        //         });
        //     }
        // }

        // old method...
        // if(mode == "modify"){
        //     for(const c of [...this.changes]){
        //         if(c.bid == b.bid && c.mode == "modify"){
        //             let s1 = JSON.stringify(c.state);
        //             let s2 = JSON.stringify();
        //             let ind = this.changes.indexOf(c);
        //             if(ind != -1) this.changes.splice(ind,1);
        //         }
        //     }
        // }
    }

    async undoredo(mode:"undo"|"redo"){
        if(this.running){
            console.warn(`can't ${mode}, already running`);
            return;
        }
        console.log(`...running ${mode}...`);
        let n = this.hist.note;

        let dir = mode == "undo" ? -1 : 1;

        let removeMode:HistChangeMode = dir == -1 ? "create" : "remove";
        let createMode:HistChangeMode = dir == -1 ? "remove" : "create";

        this.running = true;
        this.hist.note.skipOnChildRemoved = true;

        // let tmpChildren = new Map<number,Set<CreateHistChange|RemoveHistChange>>();
        let hasRemoved = new Map<number,Block<any>>();

        // >> go through changes in reverse order
        for(let i = (dir == -1 ? (this.changes.length-1) : 0); dir == -1 ? (i >= 0) : (i < this.changes.length); i += dir){
            // console.log("changes length",i,this.changes.length); // DEBUG
            let c = this.changes[i];
            let b = n.blockMap.get(c.bid) as Block<any>;
            // console.log(":::: change",c.bid);

            if(!c.state) continue; // <-- not sure if it's possible to do this without a state... not sure why this check wasn't here

            // 
            await this.notifyServerChange(mode,c);
            // 
            
            if(c.mode == createMode){
                if(c.parBid == -1) b = n;
                else b = n.blockMap.get(c.parBid) as Block<any>;
            }

            if(c.mode == removeMode && !b){
                let removed = hasRemoved.get(c.bid);
                if(removed){
                    // console.warn("using has removed...",c.bid);
                    b = removed;
                }
            }

            if(c.mode != createMode){
                if(!b){
                    console.error("very serious; block to apply UNDO change on didn't exist!!! things might be messed up!",c.bid,c,n.noteId,mode,c.mode,createMode);
                    this.hist.preStates.delete(c.bid);
                    continue;
                }
                if(b.exists()) if(!b.parent && b != n){
                    console.error("very bad; block to apply UNDO change to didn't have a parent",c.bid,c,n.noteId,b.parent);
                    continue;
                }
            }

            // 

            let create = async (c:CreateHistChange|RemoveHistChange,b:Block<any>)=>{
                let id = "";
                console.trace("---------------------","CREATEEEE",c.bid,c.state);

                if ("_" in c.state) {
                    id = c.state._;
                }
                else {
                    id = c.state._p;
                }

                let reg = ((window as any).blockReg as typeof blockReg).get(id);
                if (!reg) {
                    console.warn("couldn't find in block reg", id);
                    // continue; // failed
                    return false;
                }
                n.customBID = c.bid;
                // let o = new reg(b);
                let o = reactive(new reg(b)); // <-- (the need to call reactive here): insane how this worked for so long but is actually needed for realtime multiplayer stuff, insane
                // 
                
                let ctx:ParseContext = {
                    v:1,
                    base:c.state
                };
                await o.parse(b,ctx,c.state.d ?? {});

                // if(dir == -1){ // UNDO


                    let sub = b.getChildren()[c.ind];
                    if(!sub){
                        if(c.ind > b.getChildrenLength()) console.error(mode+": err! couldn't add newly created block with mode bc couldn't find sub to add to parent based on",c.bid,c.parBid,c.ind,sub,b.getChildrenLength());
                        // ^^^ - it's okay and expected to be equal to the length, that would place it at the last position
                        // ^^^ - UPDATE: it can actually happen like when formatting as link because something in the middle could get created and deleted in the same step, cancelling out, and then the index is different later on. hmm.
                    }
                    b.addBefore(sub,o);
                    // b.addChildBeforeIndex(c.ind,o); // <-- NEW: not sure if this is equivalent of the previous bit of code



                // }
                // else{ // REDO
                //     // let sub = b.getChildren()[c.ind-1];
                //     let sub = b.getChildren()[c.ind];
                //     if(!sub){
                //         if(c.ind > b.getChildrenLength()) console.error("REDO: err! couldn't add newly created block with redo bc couldn't find sub to add to parent based on",c.bid,c.parBid,c.ind,sub);
                //         // ^^^ - it's okay and expected to be equal to the length, that would place it at the last position
                //     }
                //     // b.addAfter(sub,o);
                //     b.addBefore(sub,o);
                // }

                this.hist.preStates.set(c.bid,{...c.state});

                // 

                // NEW
                // setTimeout(async ()=>{
                    // console.warn("------------- ADDING...");
                    let tmpC = tmpChildren.get(c.bid);
                    if(tmpC){ // <-- if there's any children waiting for this current block to be created as their parent
                        // alert("adding back tmp children: "+tmpC.size);
                        for(const tc of tmpC){
                            await create(tc,o);
                        }
                        tmpChildren.delete(c.bid);
                    }
                // },2000);

                return true;
            };

            if(c.mode == "modify" && b){ // <-- b should be defined as of check above
                let ctx:ParseContext = {
                    v:1,
                    base:c.state
                };
                await b.parse(b.parent,ctx,c.state.d ?? {}); // <-- this should be ok just doing this isn't of recreate the whole thing, probably not good for tables at the moment bc they have a complex parse method
                this.hist.preStates.set(c.bid,{...c.state});
            }
            else if(c.mode == removeMode && b){
                let checkRemoval = (bb:Block<Block<any>>)=>{ // <-- mark children recursively that will be removed after this parent has been removed so that they are skipped when coming to their own remove change event
                    for(const child of bb.getChildren()){
                        // console.log(">>>> added has removed",bb.bid,child.bid);
                        hasRemoved.set(child.bid,child);
                        checkRemoval(child);
                    }
                };
                
                if(b.exists()){
                    checkRemoval(b);
                    n.dontCallRemoveSelf = true; // <-- should we have this here?
                    b.removeSelf();
                    n.dontCallRemoveSelf = false;
                    let par = b.parent;
                    while(par && !par?.exists()){ // <-- removing this block caused the parent to be removed too -- hmm maybe i should just be disabling these auto remove things when hist is running...
                        // console.warn("set parent into hasRemoved",par.bid);
                        hasRemoved.set(par.bid,par); // <-- this is so important for getting rid of errors with things like creating new lines and images when undoing

                        par = par.parent;
                        if(!par || par.bid == -1) break;
                    }
                }
                this.hist.preStates.delete(c.bid);
            }
            else if(c.mode == createMode){
                if(b){
                    if(!await create(c,b)) continue; // <-- not sure how necessary this continue is
                }
                else{
                    if(!tmpChildren.has(c.parBid)) tmpChildren.set(c.parBid,new Set());
                    tmpChildren.get(c.parBid)?.add(c);
                }
            }
            else if(c.mode == "move" && b){
                let parId = dir == 1 ? c.parBid : c.oldParBid;
                let newPar = parId == -1 ? n : n.blockMap.get(parId);
                if(newPar){
                    let ind = (dir == 1 ? c.ind : c.oldInd);
                    // newPar.addChildBeforeIndex(ind,b);
                    b.moveTo(newPar,ind);
                }
                else{
                    console.error("not good!! didn't know where to put new block when moving",mode,c);
                }
            }
        }

        if(dir == -1){ // <-- ONLY FOR UNDO
            // >> restore to this action's preState map
            for(const [bid,state] of this.preStates){
                let b = n.blockMap.get(bid);
                if(!b){
                    // console.error("very bad! when restoring to action's preState map when undoing, couldn't find block",bid,state,n.noteId);
                    this.hist.preStates.delete(bid);
                    continue;
                }
                if(!b.parent){
                    console.error("very bad; block to apply undo preState map restore didn't have a parent",bid,state,n.noteId,b.parent);
                    continue;
                }

                let ctx:ParseContext = {
                    v:1,
                    base:state
                };

                await b.parse(b.parent,ctx,state.d ?? {}); // <-- hopefully is okay but not for tables right now
                this.hist.preStates.set(bid,{...state});
            }
        }

        // 

        // NOTE: not sure if this delay is necessary, there's still a weird bug with pressing delete on a single blank line to bring text up causing the caret to be placed in an invalid spot
        wait2(0).then(()=>{
            if(dir == -1){ // UNDO
                this.restoreLoc(this.preLoc);
                this.restoreSel(this.preSel);
            }
            else{ // REDO
                this.restoreLoc(this.postLoc);
                this.restoreSel(this.postSel);
            }
        });

        wait2(1).then(()=>cursor.moveToCursor()); // <-- in some cases it visually places the cursor in the wrong place without this

        // 

        this.running = false;
        this.hist.note.skipOnChildRemoved = false;
        this.hist.note.applyAction("hist-"+mode);
    }
    // async _undo(){
    //     if(this.running){
    //         console.warn("can't undo, already running");
    //         return;
    //     }
    //     console.log("...[1] un-doing...");
    //     let n = this.hist.note;

    //     this.running = true;

    //     // let tmpChildren = new Map<number,{
    //     //     b:Block<any>,
    //     //     c:RemoveHistChange
    //     // }>();
    //     let tmpChildren = new Map<number,Set<RemoveHistChange>>();

    //     // >> go through changes in reverse order
    //     for(let i = this.changes.length-1; i >= 0; i--){
    //         // console.log("changes length",i,this.changes.length); // DEBUG
    //         let c = this.changes[i];
    //         let b = n.blockMap.get(c.bid);
            
    //         if(c.mode == "remove"){
    //             if(c.parBid == -1) b = n;
    //             else b = n.blockMap.get(c.parBid);
    //         }

    //         if(c.mode != "remove"){
    //             if(!b){
    //                 if(c.mode != "create") console.error("very serious; block to apply UNDO change on didn't exist!!! things might be messed up!",c.bid,c,n.noteId);
    //                 this.hist.preStates.delete(c.bid);
    //                 continue;
    //             }
    //             if(!b.parent && b != n){
    //                 console.error("very bad; block to apply UNDO change to didn't have a parent",c.bid,c,n.noteId,b.parent);
    //                 continue;
    //             }
    //         }

    //         // 

    //         let create = async (c:RemoveHistChange,b:Block<any>)=>{
    //             let id = "";

    //             if ("_" in c.state) {
    //                 id = c.state._;
    //             }
    //             else {
    //                 id = c.state._p;
    //             }

    //             let reg = ((window as any).blockReg as typeof blockReg).get(id);
    //             if (!reg) {
    //                 console.warn("couldn't find in block reg", id);
    //                 // continue; // failed
    //                 return false;
    //             }
    //             n.customBID = c.bid;
    //             let o = new reg(b);
    //             // 
                
    //             let ctx:ParseContext = {
    //                 v:1,
    //                 base:c.state
    //             };
    //             await o.parse(b,ctx,c.state.d ?? {});

    //             let sub = b.getChildren()[c.ind];
    //             if(!sub){
    //                 if(c.ind > b.getChildrenLength()) console.error("err! couldn't add newly created block with redo bc couldn't find sub to add to parent based on",c.bid,c.parBid,c.ind,sub);
    //                 // ^^^ - it's okay and expected to be equal to the length, that would place it at the last position
    //             }
    //             b.addBefore(sub,o);

    //             this.hist.preStates.set(c.bid,{...c.state});

    //             // 

    //             let tmpC = tmpChildren.get(c.bid);
    //             if(tmpC){ // <-- if there's any children waiting for this current block to be created as their parent
    //                 for(const tc of tmpC){
    //                     await create(tc,o);
    //                 }
    //                 tmpChildren.delete(c.bid);
    //             }

    //             return true;
    //         };

    //         if(c.mode == "modify" && b){ // <-- b should be defined as of check above
    //             let ctx:ParseContext = {
    //                 v:1,
    //                 base:c.state
    //             };
    //             await b.parse(b.parent,ctx,c.state.d ?? {}); // <-- this should be ok just doing this isn't of recreate the whole thing, probably not good for tables at the moment bc they have a complex parse method
    //             this.hist.preStates.set(c.bid,{...c.state});
    //         }
    //         else if(c.mode == "create" && b){
    //             b.removeSelf();
    //             this.hist.preStates.delete(c.bid);
    //         }
    //         else if(c.mode == "remove"){
    //             if(b){
    //                 if(!await create(c,b)) continue; // <-- not sure how necessary this continue is
    //             }
    //             else{
    //                 if(!tmpChildren.has(c.parBid)) tmpChildren.set(c.parBid,new Set());
    //                 tmpChildren.get(c.parBid)?.add(c);
    //             }
    //         }
    //     }

    //     // >> restore to this action's preState map
    //     for(const [bid,state] of this.preStates){
    //         let b = n.blockMap.get(bid);
    //         if(!b){
    //             // console.error("very bad! when restoring to action's preState map when undoing, couldn't find block",bid,state,n.noteId);
    //             this.hist.preStates.delete(bid);
    //             continue;
    //         }
    //         if(!b.parent){
    //             console.error("very bad; block to apply undo preState map restore didn't have a parent",bid,state,n.noteId,b.parent);
    //             continue;
    //         }

    //         let ctx:ParseContext = {
    //             v:1,
    //             base:state
    //         };

    //         await b.parse(b.parent,ctx,state.d ?? {}); // <-- hopefully is okay but not for tables right now
    //         this.hist.preStates.set(bid,{...state});
    //     }

    //     this.running = false;
    // }
    // async _redo(){
    //     if(this.running){
    //         console.warn("can't undo, already running");
    //         return;
    //     }
    //     console.log("...[2] re-doing...");
    //     let n = this.hist.note;

    //     this.running = true;

    //     // >> go through changes in forward order
    //     for(let i = 0; i < this.changes.length; i++){
    //         // console.log("changes length",i,this.changes.length); // DEBUG
    //         const c = this.changes[i];
    //         let b = n.blockMap.get(c.bid);

    //         if(c.mode == "create"){
    //             if(c.parBid == -1) b = n;
    //             else b = n.blockMap.get(c.parBid);
    //         }

    //         if(!b){
    //             if(c.mode != "remove") console.error("very serious; block to apply redo change on didn't exist!!! things might be messed up!",c.bid,c,n.noteId);
    //             this.hist.preStates.delete(c.bid);
    //             continue;
    //         }
    //         if(!b.parent && b != n){
    //             console.error("very bad; block to apply redo change to didn't have a parent",c.bid,c,n.noteId,b.parent);
    //             continue;
    //         }

    //         // 

    //         if(c.mode == "modify"){
    //             let ctx:ParseContext = {
    //                 v:1,
    //                 base:c.state
    //             };
    //             await b.parse(b.parent,ctx,c.state.d ?? {});
    //             this.hist.preStates.set(c.bid,{...c.state});
    //         }
    //         else if(c.mode == "remove"){
    //             b.removeSelf();
    //             this.hist.preStates.delete(c.bid);
    //         }
    //         else if(c.mode == "create"){
    //             let id = "";

    //             if ("_" in c.state) {
    //                 id = c.state._;
    //             }
    //             else {
    //                 id = c.state._p;
    //             }
                
    //             // console.log(111,id);

    //             let reg = ((window as any).blockReg as typeof blockReg).get(id);
    //             if (!reg) {
    //                 console.warn("couldn't find in block reg", id);
    //                 continue; // failed
    //             }
    //             n.customBID = c.bid;
    //             let o = new reg(b);
    //             // console.log(222,"new o",o);
    //             // 
                
    //             let ctx:ParseContext = {
    //                 v:1,
    //                 base:c.state
    //             };
    //             await o.parse(b,ctx,c.state.d ?? {});

    //             let sub = b.getChildren()[c.ind-1];
    //             if(!sub){
    //                 if(c.ind > b.getChildrenLength()) console.error("err! couldn't add newly created block with redo bc couldn't find sub to add to parent based on",c.bid,c.parBid,c.ind,sub);
    //             }
    //             b.addAfter(sub,o);

    //             this.hist.preStates.set(c.bid,{...c.state});
    //         }
    //     }

    //     this.running = false;
    // }
}

type HARegData = {
    mergable?:boolean;
    maxWaitTime?:number;
};
class HAReg{
    constructor(){
        this.haReg = new Map();
    }
    haReg:Map<string,HARegData>;

    get<T extends string>(id:T){
        return this.haReg.get(id);
    }
    add<T extends string>(...list:{
        type:T[];
        data:HARegData;
    }[]){
        for(const c of list){
            for(const t of c.type){
                this.haReg.set(t,c.data);
            }
        }
    }
}
const haReg = new HAReg();


export type HAType = 
    "type" | "format_text" | 
    "line-above" | "line-below" |
    "shift-enter" | "enter" |
    "add-icon" |
    "de-indent" | "indent-by" |
    "backspace-word" | "backspace" | "delete-word" | "delete" | "backspace-line-start" |
    "add-image" | "add-table" | "edit-table" |
    "remove-shorthand" | 
    "paste-text" |
    "add-custom" |
    "modify-checked" |
    "move-block-vertically" |
    "swap-block-type";

const typeMaxWaitTime = 700; // 1000

haReg.add<HAType>({
    type:["type","backspace","delete"],
    data:{
        mergable:true,
        maxWaitTime:typeMaxWaitTime
    }
});

// utility

export type CursorLoc = {
    bid:number; // at the moment pids are not guarranteed to be the same when restoring states and likely won't be, but bids will always, and every text part also has a unique bid
    si:number;
};
export type CursorSel = {
    start:CursorLoc;
    end:CursorLoc;
    reverse:boolean;
};

// 

console.log(":: loaded history system");
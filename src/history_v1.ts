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

import { shallowReactive } from "vue";
import type { B_TextPart } from "./util";
import { wait2 } from "./util2";

export class Hist{
    constructor(){
        this.handleHistFinishes();
    }
    running = false; // if it's running actively while undoing/redoing, then you can't add to actions
    // canReceive = false; // change this just when applyAction() so we don't get duplicates; this determines whether doing an action will add to the history action list or not

    accumulate = false; // change this for applyAction() to accumulate every change into one history action

    canAddToActions(){
        if(this.running) return false;
        // return this.canReceive;
        return this.accumulate;
    }

    actions:HistAction[] = shallowReactive([]);
    static globalActions:HistAction[] = shallowReactive([]);

    // 

    active?:HistAction;
    start(ha:HistAction){
        // if(!(window as any).cursor) return;
        if(!this.canAddToActions()) return;
        if(this.active){
            this.finish(); // finish the active one
            // ...or merge into the active?
        }
        else this.active = ha;
        ha.start(this);
    }
    finish(){
        if(!this.active) return;
        this.active.finish();
        this.active = undefined;
    }

    add(ha:HistAction){
        this.actions.push(ha); // <-- hopefully good enough for now
    }
    addOp(ho:HistOp){
        if(!this.active){
            console.error("there wasn't any active to add to, not good!!!");
            return;
        }

        this.active.add(ho);
    }

    handleHistFinishes(){
        if(!this) return;
        requestAnimationFrame(this.handleHistFinishes);

        let a = this.active;
        if(!a) return;

        let dif = Date.now() - a.timestamp;
        if(dif > a.getMaxDelayTime()){
            this.finish();
        }
    }
}

export abstract class HistOp{
    abstract getId():string;
    hist!:Hist;
    action!:HistAction;

    // for saving before data
    constructor(){

    }

    // for saving after data
    finished = false;
    superFinish(){
        if(this.finished) return;
        this.finished = true;
    }
    abstract finish(...args:any[]):void;

    abstract undo():Promise<void>;
    abstract redo():Promise<void>;

    // built in

    err(){
        console.error("A SERIOUS problem has occurred in undo/redo");
    }

    get c(){
        // return cursor;
        return (window as any).cursor;
    }
    get n(){
        return this.c?.note!;
    }
    get p(){
        return this.c?.part!;
    }
    
    async goto(loc:CursorLoc){
        let p = this.c.note?.partMap.get(loc.pid) as B_TextPart;
        if(!p){
            this.err();
            return;
        }
        this.c.gotoPart(p,loc.si);
        await wait2(0);
    }
}

export abstract class HistAction{
    abstract getId():string;
    hist!:Hist;

    constructor(){
        this.timestamp = Date.now();

        this.beforeLoc = this.saveLoc();
        this.beforeSel = this.saveSel();
    }

    add(ho:HistOp){
        this.ops.push(ho);
    }

    /**
     * Required at start
     */
    start(hist:Hist){
        this.hist = hist;
        return this;
    }

    finished = false;
    /**
     * Required to be called after finishing
     */
    finish(){
        if(this.finished) return;
        this.finished = true;
        this.loc = this.saveLoc();
        this.sel = this.saveSel();

        // add to actual history...
        this.hist.add(this);
    }

    get c(){
        return (window as any).cursor;
    }
    
    private saveLoc():CursorLoc{
        let c = this.c;
        if(!c) return {pid:-1,si:0};
        return {
            pid:c.part?.pid ?? -1,
            si:c.si
        };
    }
    private saveSel():CursorSel|undefined{
        let c = this.c;
        if(!c) return;
        let t = c.tmpSel;
        if(!t.enabled || !t.startPart || !t.endPart) return;
        return {
            start:{
                pid:t.startPart.pid,
                si:t.startI
            },
            end:{
                pid:t.endPart.pid,
                si:t.endI
            },
            reverse:t.reverse
        };
    }

    beforeLoc:CursorLoc;
    beforeSel?:CursorSel;
    loc!:CursorLoc;
    sel?:CursorSel;

    timestamp:number;

    ops:HistOp[] = [];
    
    isDelayable(){
        return false;
    }
    getMaxDelayTime(){
        return 200;
    }

    // abstract save():Promise<void>; // <-- shouldn't need this if we rely on the accumulation method instead

    // 

    async undo(){
        // run through the ops and undo


    }
    async redo(){
        // run through the ops and redo
    }
}

// utility

export type CursorLoc = {
    pid:number;
    si:number;
};
export type CursorSel = {
    start:CursorLoc;
    end:CursorLoc;
    reverse:boolean;
};

// 

console.log(":: loaded history system");
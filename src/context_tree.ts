import type { Block } from "./util";

export class ContextTree{
    constructor(){

    }

    /**
     * Mapped from block type to Block
     * 
     * (For recency data like having a table formatting option in the toolbar -- information from different blocks that represent your current location)
     */
    _refs = new Map<string,Block<any>>();
    
    /**
     * (For modifying what actions you can and can't do in this current location/context)
     */
    _vals = {
        backspaceLineStart: new CTVal(true),
        userRemovable: new CTVal(true),
    };

    reset(){
        this._refs.clear();
        for(const key in this._vals){
            const k = key as keyof typeof this._vals;
            const v = this._vals[k];
            v.reset();
        }
    }

    run(b:Block<any>){
        this.reset();

        let path = b.getBlockPath();
        for(const par of path){
            let ctx:ContextCheckCtx = {
                c:this,
                b,
                res:{
                    saveRef:false
                }
            };
            par.applyContextCheck(ctx);

            if(ctx.res.saveRef){
                this._refs.set(par.getId(),par);
            }
        }
    }

    get(key:keyof typeof this._vals){
        return this._vals[key].v;
    }
    set(key:keyof typeof this._vals,val:typeof this._vals[typeof key]['v'],by:Block<any>,override=false){
        let v = this._vals[key];
        if(!v) return;
        if(!override) if(v.by) return; // if not overrding and if this value has already been set by someone else, then ignore this new request
        v.by = by;
        v.v = val;
    }
    getVal(key:keyof typeof this._vals){
        return this._vals[key];
    }
    /**
     * @param type block type of most recent kind of this block in the reference path
     */
    getRef(type:string){
        return this._refs.get(type);
    }
}

export type ContextCheckCtx = {
    c:ContextTree;
    b:Block<any>;

    // response data
    res:{
        /**
         * Save this block with it's corresponding block type into the context tree reference map for recency data (like having a table formatting option in the toolbar)
         */
        saveRef:boolean;
    }
};

export class CTVal<T>{
    constructor(v:T){
        this.v = v;
        this.init = v;
    }
    reset(){
        this.v = this.init;
        this.by = undefined;
    }
    v:T;
    init:T;

    /**
     * The influencer of the value change
     * 
     * Once this variable is set when going up the tree and the influencing block is set, others won't override it ...should it be like this?
     */
    by?:Block<any>;
}
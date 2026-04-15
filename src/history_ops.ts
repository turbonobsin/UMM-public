import { HistOp, type CursorLoc } from "./history_v1";
import { wait } from "./util";

export class HO_AddText extends HistOp{
    getId(): string {
        return "add_text";
    }

    text!:string;

    constructor(
        // public loc:CursorLoc,
    ){
        super();
    }

    finish(text:string): void {
        this.text = text;
    }

    async undo(): Promise<void> {
        // await this.goto(this.loc);
        let c = this.c;
        if(!c.part){
            this.err();
            return;
        }
        let p = c.part;

        c.setTmpSel(
            p,
            // this.loc.si - this.text.length,
            c.si - this.text.length,
            p,
            // this.loc.si
            c.si
        );
        await c.backspaceSel();
    }
    async redo(): Promise<void> {
        // await this.goto(this.loc);
        await this.c.add(this.text);
    }
}

// export class HO_RemoveText extends HistOp{
//     getId(): string {
//         return "remove_text";
//     }

//     async undo(): Promise<void> {
        
//     }
//     async redo(): Promise<void> {
        
//     }
// }

export class HO_SetText extends HistOp{
    getId(): string {
        return "set_text";
    }

    beforeText:string = ""; // before text
    text:string = ""; // after text
    keep = false;

    constructor(beforeText:string){
        super();
        this.beforeText = beforeText;
    }

    finish(text:string,keep:boolean): void {
        this.text = text;
        this.keep = keep;
    }

    async undo(): Promise<void> {
        let p = this.c.part!;
        p.setText(this.beforeText,true); // <-- probably want to keep no matter what here
        await wait(0); // <-- not sure if this is necessary
    }
    async redo(): Promise<void> {
        let p = this.c.part!;
        p.setText(this.text,this.keep);
        await wait(0);
    }
}

export class HO_IndentBy extends HistOp{
    getId(): string {
        return "indent_by";
    }

    amt = 0;
    goToFirstAfter = false;

    constructor(){
        super();
    }

    finish(amt:number,goToFirstAfter:boolean): void {
        let p = this.p;
        this.amt = amt;
        this.goToFirstAfter = goToFirstAfter;
    }

    // 

    async undo(): Promise<void> {
        let p = this.p;
        p.indentBy(-this.amt);
        await wait(1);
    }
    async redo(): Promise<void> {
        let p = this.p;
        p.indentBy(this.amt,this.goToFirstAfter);
        await wait(1); // <-- just in case?
    }
}

// export class HO_ChangeIndent extends HistOp{
//     getId(): string {
//         return "change_indent";
//     }

//     indentB = 0;
//     indent = 0;

//     constructor(){
//         super();
//         let p = this.p;
//         this.indentB = p.indent;
//     }

//     finish(): void {
//         let p = this.p;
//         this.indent = p.indent;
//     }

//     // 

//     async undo(): Promise<void> {
//         let p = this.p;
//         p.indentBy();
//     }
//     async redo(): Promise<void> {
        
//     }
// }
import { HistAction } from "./history_v1";

export class HA_Type extends HistAction{
    getId(): string {
        return "type";
    }
    
    isDelayable(): boolean {
        return true;
    }
    getMaxDelayTime(): number {
        return 500; // 500 ms for how long each chunk can last at most
    }

    async save(): Promise<void> {
        
    }
}

export type ChangeIndentVersion = "by" | "to";
export class HA_ChangeIndent extends HistAction{
    getId(): string {
        return "change_indent";
    }

    constructor(public version:ChangeIndentVersion){
        super();
    }
}
export class HA_IndentBy extends HistAction{
    getId(): string {
        return "indent_by";
    }

    constructor(){
        super();
    }
}
import type { RetType } from "@/components/composables/dropdown";
import type { FileContents, Workspace } from "@/file_system";

export type OpenedFile<T> = {
    ws:Workspace;
    contents:FileContents;
    path:string;

    name:string;
    saved:boolean;

    data:T;
};
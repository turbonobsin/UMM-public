import type { Workspace } from "@/file_system";
import type { TextAlignment } from "@/util";
import type { Component, Raw, Ref } from "vue";

export type RetType<T> = (()=>T) | T;

export type DropdownCont = {
    x?:number;
    y?:number;
    list:RetType<DropdownItem<any>[]>;
    onclose?:()=>void;

    minWidth?:string;
    /**
     * NOTE: Default value is now true
     */
    hitBg?:RetType<boolean>;
};

export type DropdownItemType = "loading" | "multi" | "multi-v" | "hr" | "vr" | "input";

export type IconPlateData = {
    bg?:string;
    color?:string;
    autoColor?:boolean;
    autoBg?:boolean;
    outline?:boolean;
    fill?:boolean;
};

export type DropdownItem<T> = {
    label?:RetType<string>;
    icon?:RetType<string>;
    iconFilled?:RetType<boolean>;
    sub?:RetType<DropdownCont>;
    onclick?:(item:DropdownItem<T>,ctx:DropdownItemContext)=>void|Promise<void>;
    onevt?:(evt:string,...data:any[])=>void|Promise<void>;

    classes?:RetType<string[]>;
    type?:RetType<DropdownItemType>;
    id?:string;

    iconPlate?:RetType<IconPlateData>;

    iconOnly?:RetType<boolean>;
    align?:RetType<TextAlignment>;
    width?:RetType<string>;
    noShrink?:RetType<boolean>;

    // 
    multiItems?:DropdownItem<any>[];
    // 
    oninput?:(text:string)=>void|Promise<void>;
    onsubmit?:(text:string,close:(...args:any[])=>any)=>void|Promise<void>;
    submitBtn?:{};
    submitData?:RetType<{
        placeholder?:string;
        v?:any;
        // vRef?:Ref<any>;
        inputType?:"text"|"checkbox"|"number"|"password";
        min?:number;
        max?:number;
    }>;
    // 

    noPointerEvents?:RetType<boolean>;

    comp?:Raw<Component>; // wrapper comp
    fullComp?:Raw<Component>;

    custom?:T;
};

export type DropdownItemContext = {
    closeAfter:boolean;
};

// Specific

export type DD_WorkspaceItem = {
    ws:Workspace;
};
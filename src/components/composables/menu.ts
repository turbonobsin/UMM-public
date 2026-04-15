import type { Component, Raw, Ref } from "vue";
import type { DropdownCont, DropdownItem, RetType } from "./dropdown";
import type { ButtonSize, ButtonType } from "@/util";

export type MenuPosition = {
    type:"center";
} | {
    type:"fixed";
    x:number;
    y:number;
} | {
    type:"mouse";
    dx?:number;
    dy?:number;
} | {
    type:"static"
};

export type MenuSize = {
    width?:string;
    height?:string;
};

export type ML_Region = {
    type:"custom";
    props?:Record<string,any>;
    comp?:Raw<Component>;
} | {
    type:"box";
    list:ML_Region[];
} | {
    type:"list";
    dir:"h"|"v";
    list:ML_Region[];
} | {
    type:"dd",
    dd:DropdownCont;
} | {
    type:"entry", // <-- maybe?
    label?:string;
    placeholder?:string;
    inputType?:"text"|"checkbox"|"password";
    vModel:Ref<any>;
};

export type MenuHeader = {
    title:string;
};

export type MenuCtx = {
    dontCloseAfter?:boolean;
};

export type MenuFooterBtn = {
    label:string;
    icon?:string;
    fill?:boolean;
    type?:ButtonType;
    size?:ButtonSize;
    onclick:(ctx:MenuCtx)=>void|Promise<void>;
    // justifySelf?:string;
    marginRight?:string;
    marginLeft?:string;
};

export type Menu = {
    size:MenuSize;
    pos:MenuPosition;
    header:MenuHeader;
    
    layout:RetType<ML_Region>;

    footer:{
        dd?:DropdownItem<any>[];
        btns?:MenuFooterBtn[];
    };

    onclose?:()=>void;
};
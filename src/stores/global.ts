import type { DropdownCont } from "@/components/composables/dropdown";
import type { Menu } from "@/components/composables/menu";
import { RemoteWorkspace, type Workspace } from "@/file_system";
import type { Note } from "@/util";
import type { ActivityBarItem } from "@/util2";
import { defineStore } from "pinia";
import { markRaw, ref, watchEffect } from "vue";

export let gmx = 0;
export let gmy = 0;

export function setGMXMY(mx:number,my:number){
    gmx = mx;
    gmy = my;
}

export const supportsLocalWorkspaces = ref(false);
if("showDirectoryPicker" in window) supportsLocalWorkspaces.value = true;

export const useGlobalStore = defineStore("global",()=>{

    // the selection canvas
    
    const selCan = ref<HTMLCanvasElement>();
    const selCtx = ref<CanvasRenderingContext2D>();
    
    // test points

    type TestPoint = {
        x:number;
        y:number;
        w?:number;
        h?:number;
        color?:string;
    };
    const testPoints = ref<TestPoint[]>([]);

    // workspace

    /**
     * Reference to the current opened workspace
     */
    const ws = ref<Workspace>();

    const openFiles = ref<Note[]>([]);

    // 

    const contextMenu = ref<DropdownCont>();
    const dropdowns = ref<Set<DropdownCont>>(new Set());

    let mx = 0;
    let my = 0;

    function closeDropdowns(){
        if(contextMenu.value){
            contextMenu.value.onclose?.();
        }
        contextMenu.value = undefined;
        for(const dd of dropdowns.value){
            dd.onclose?.();
        }
        dropdowns.value.clear();
    }
    function openDropdown(dd:DropdownCont){
        dropdowns.value.add(dd);
    }

    // 

    const menus = ref<Set<Menu>>(new Set());

    function closeMenu(m:Menu){
        menus.value.delete(m);
    }
    function closeAllMenus(){
        for(const menu of menus.value){
            menu.onclose?.();
        }
        menus.value.clear();
    }
    function openMenu(m:Menu){
        menus.value.add(m);
    }
    
    // Tabs

    const activeTab = ref<ActivityBarItem>();
    function selectTab(item:ActivityBarItem){
        activeTab.value = item;
    }
    
    // 
    
    function $reset(){}
    
    return {
        selCan,
        selCtx,
        testPoints,

        ws,
        openFiles,

        contextMenu,
        dropdowns,
        mx,my,
        closeDropdowns,
        openDropdown,

        menus,
        closeMenu,
        closeAllMenus,
        openMenu,

        activeTab,
        selectTab,
        
        $reset
    };
});

setTimeout(()=>{
    (window as any).GS = useGlobalStore();
},500);
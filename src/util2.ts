import type { Component, Raw } from "vue";
import type { SerializeContext } from "./util";
import type { DropdownCont, RetType } from "./components/composables/dropdown";

export function wait2(delay: number) {
	// if(delay == 0) delay = 1;
	// delay *= 400;
	// if(delay > 1000) delay = 1000;
	return new Promise<void>(resolve => {
		setTimeout(() => {
			resolve();
		}, delay);
	});
}

export function getBaseSerializeCtx():SerializeContext{
	return {
		v: 1,
		base: undefined
	};
};

// 

export function isMacOS(){
	if("userAgentData" in navigator && navigator.userAgentData && typeof navigator.userAgentData == "object"){
		return (navigator.userAgentData as any).platform.toLowerCase().includes("mac");
	}

	return navigator.platform?.toLowerCase().startsWith("mac");
}
export const cmdSym = "⌘";
export const optionSym = "⌥";

// 

export type ActivityBarItem = {
    icon:RetType<string>;
} & (
    {
        type:"tab";
        id:string;
        comp?:Raw<Component>;
    } |
    {
        type:"popout";
        dd:DropdownCont;
    }
);

export type ActivityBarGroup = {
    id:string;
    items:RetType<ActivityBarItem[]>;
	skip?:RetType<boolean>;
};

export type ActivityBarOptions = {
    groups:ActivityBarGroup[];
};
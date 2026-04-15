import { ref } from "vue";
import { adjustColorForTheme } from "./color_util";
import { getSavedTheme, getThemeMode, themeMode } from "./themes";

type ColorRegItem = {
    light:string;
    dark:string;
};

export const colorRegUpdate = ref(0);

let verbose = false;

class ColorReg{
    reg = new Map<string,ColorRegItem>();

    get(color:string): string{
        let c = this.reg.get(color); // <-- i know this will have duplicates for colors like #000 and #000000 but it's faster this way
        // if(c) return c[getThemeMode()];
        if(c) return c[themeMode.value];

        let item:ColorRegItem = {
            light:adjustColorForTheme(color,false),
            dark:adjustColorForTheme(color,true)
        };
        if(verbose) console.log("SET color reg item for: ",color,item.light,item.dark);
        this.reg.set(color,item);
        return item[themeMode.value];
    }

    update(){
        colorRegUpdate.value++;
    }
}

export const colorReg = new ColorReg();
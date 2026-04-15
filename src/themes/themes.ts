import { ref } from "vue";
import { colorReg } from "./color_registry";

const THEME_KEY = "editor-theme";

// export type CoreThemeIds = "default" | "warm" | "natural" | "days" | "solarized" | "coffee" | "mint";
// export type CoreThemes = `${CoreThemeIds}-${'light'|'dark'}`;
export type CoreThemes = 
    "default-light" | "default-dark" | "rose-light" | "forest-dark" | "warm-light" | "warm-dark" | "dawn-light" | "midnight-dark"
    | "solarized-light" | "solarized-dark" | "coffee-light" | "coffee-dark" | "mint-light" | "mint-dark";

// type ThemeOption = {
//     id:string;
//     name:string;
//     desc?:string;
// }
type Theme<T extends string> = {
    id:T;
    name:string;
    desc:string;
    dark:boolean;
    // light?:ThemeOption;
    // dark?:ThemeOption;
};

export const themeReg:Record<string,Theme<string>> = {};

export function regTheme<T extends string>(...themes:Theme<T>[]){
    for(const theme of themes){
        themeReg[theme.id] = theme;
    }
}

regTheme<CoreThemes>(
    {
        id:"default-light",
        name:"Default Light",
        desc:"The default light theme.",
        dark:false
    },
    {
        id:"default-dark",
        name:"Default Dark",
        desc:"The default dark theme.",
        dark:true
    },
    // {
    //     id:"warm-light",
    //     name:"Warm Light",
    //     desc:"A warm light theme.",
    //     dark:false
    // },
    // {
    //     id:"warm-dark",
    //     name:"Warm Dark",
    //     desc:"A warm dark theme.",
    //     dark:true
    // },
    // {
    //     id:"rose-light",
    //     name:"Rose Light",
    //     desc:"",
    //     dark:false
    // },
    // {
    //     id:"forest-dark",
    //     name:"Forest Dark",
    //     desc:"",
    //     dark:true
    // },
    {
        id:"dawn-light",
        name:"Dawn Light",
        desc:"",
        dark:false
    },
    {
        id:"midnight-dark",
        name:"Midnight Dark",
        desc:"",
        dark:true
    },
    {
        id:"solarized-light",
        name:"Solarized Light",
        desc:"",
        dark:false
    },
    {
        id:"solarized-dark",
        name:"Solarized Dark",
        desc:"",
        dark:true
    },
    {
        id:"coffee-light",
        name:"Coffee Light",
        desc:"",
        dark:false
    },
    {
        id:"coffee-dark",
        name:"Coffee Dark",
        desc:"",
        dark:true
    },
    {
        id:"mint-light",
        name:"Mint Light",
        desc:"",
        dark:false
    },
    {
        id:"mint-dark",
        name:"Mint Dark",
        desc:"",
        dark:true
    }
);

// 

export function getSavedTheme(){
    return localStorage.getItem(THEME_KEY);
}

export function getThemeMode(){
    let theme = getSavedTheme() ?? "default-light";
    // let [id,mode] = theme.split("-",2);
    let t = themeReg[theme] ?? themeReg['default-light'];
    return t.dark ? "dark" : "light";
}
export const themeMode = ref<"dark"|"light">("light");
export const activeTheme = ref("default-light");

export function saveTheme<T extends string>(theme:T){
    localStorage.setItem(THEME_KEY,theme);
}

export function saveCoreTheme(theme:CoreThemes){
    saveTheme(theme);
}

export function applyTheme<T extends string>(theme:T){
    console.log(":: applied theme:",theme);
    document.documentElement.setAttribute("data-theme",theme);
    let t = themeReg[theme] ?? themeReg['default-light'];
    document.documentElement.setAttribute("data-theme-style",t.dark ? "dark" : "light");
    colorReg.update();

    themeMode.value = t.dark ? "dark" : "light";
    activeTheme.value = t.id;
}

// 

export function switchTheme<T extends string>(theme:T){
    applyTheme(theme);
    saveTheme(theme);
}
(window as any).switchTheme = switchTheme;

export function prefersSystemDark(){
    const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark;
}

// startup

const saved = getSavedTheme();
if(saved){
    applyTheme(saved);
}
else{
    applyTheme<CoreThemes>(prefersSystemDark() ? "default-dark" : "default-light");
}
import { resolveFileName } from "./file_system";

export type IconType = "none" | "note" | "img" | "audio" | "vid";
export type IconData = {
    type:IconType;
    color:string;
    icon:string;
    ext:string[];
};
const iconReg = new Map<IconType,IconData>();
const iconExtReg = new Map<string,IconType>();
function regIconSet(type:IconType,data:Omit<IconData,"type">){
    iconReg.set(type,{
        ...data,
        type
    });

    for(const ext of data.ext){
        iconExtReg.set(ext,type);
    }
}
function getDataByExt(ext:string){
    let type = iconExtReg.get(ext);
    if(!type) return;
    return iconReg.get(type);
}

regIconSet("note",{
    icon:"sticky_note_2",
    color:"hotpink",
    ext:[
        "umm"
    ]
});

regIconSet("img",{
    icon:"photo",
    color:"limegreen",
    ext:[
        "png",
        "jpg",
        "jpeg",
        "tiff",
        "gif",
        "avif",
        "webp"
    ]
});

regIconSet("audio",{
    icon:"music_note_2",
    color:"magenta",
    ext:[
        "mp3","wav","m4a","ogg"
    ]
});

regIconSet("vid",{
    icon:"camera",
    color:"rebeccapurple",
    ext:[
        "mp4",
        "mkv",
        "mov",
        "webm"
    ]
});

export function getIcon(name:string){
    // if(name.endsWith(".umm")) return "sticky_note_2";
    // if(name.endsWith(".umm")) return "notes";
    // if(name.endsWith(".png")) return "photo"; // camera
    let [fname,ext] = resolveFileName(name);
    
    let data = getDataByExt(ext);
    if(data) return data.icon;
    
    return "notes";
}
export function getIconData(name:string): IconData{
    // if(name.endsWith(".umm")) return "sticky_note_2";
    // if(name.endsWith(".umm")) return "notes";
    // if(name.endsWith(".png")) return "photo"; // camera
    let [fname,ext] = resolveFileName(name);
    
    let data = getDataByExt(ext);
    if(data) return data;
    
    return {
        type:"none",
        icon:"notes",
        color:"transparent",
        ext:[]
    };
}

(window as any).iconReg = iconReg;
(window as any).iconExtReg = iconExtReg;
(window as any).getIconData = getIconData;
(window as any).resolveFileName = resolveFileName;

console.log(":: loaded file icon registry");
import AudioLayout from "@/components/files_layouts/AudioLayout.vue";
import BasicNoteLayout from "@/components/files_layouts/BasicNoteLayout.vue";
import ImageLayout from "@/components/files_layouts/ImageLayout.vue";
import VideoLayout from "@/components/files_layouts/VideoLayout.vue";
import { markRaw, type Component, type Raw } from "vue";

export type FileLayout = {
    /**
     * Not including the dot
     */
    ext:string[];

    comp:Raw<Component>;
};

// 

class FileLayoutReg{
    constructor(){
        this.map = new Map();
    }
    
    // ext to FileLayout
    map:Map<string,FileLayout>;

    reg(...items:FileLayout[]){
        for(const item of items){
            for(const ext of item.ext){
                this.map.set(ext,item);
            }
        }
    }

    get(ext:string){
        return this.map.get(ext) ?? this.map.get("umm");
    }
}
export let fileLayoutReg = new FileLayoutReg();

// 

fileLayoutReg.reg(
    {
        ext:["umm"],
        comp:markRaw(BasicNoteLayout)
    },
    {
        ext:["png","jpg","jpeg","gif","tiff","apng","webp"],
        comp:markRaw(ImageLayout)
    },
    {
        ext:["mp3","wav","m4a","ogg"], // probably others
        comp:markRaw(AudioLayout)
    },
    {
        ext:["mp4","mov","webm","mkv"], // probably others, mkv might not work on browsers idk
        comp:markRaw(VideoLayout)
    }
);
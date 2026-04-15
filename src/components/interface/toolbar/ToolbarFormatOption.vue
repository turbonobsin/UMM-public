<script setup lang="ts">
import ToggleIconButton from '@/components/util/ToggleIconButton.vue';
import type { Cursor2, TB_Text } from '@/util';
import { computed } from 'vue';

const props = defineProps<{
    c:Cursor2;
    type:Exclude<keyof typeof TB_Text.FORMAT,"color"|"bg"|"size">;
    icon:string;

    customCheck?:(p:TB_Text)=>boolean;
    customApply?:(v:boolean)=>void;
}>();

const val = computed(()=>{
    // let c = props.c;
    let p = props.c.part as TB_Text|undefined;
    if(props.c.tmpSel.enabled) p = props.c.tmpSel.startPart as TB_Text|undefined;
    if(!p) return false;
    // if(!c.tmpSel.enabled){
    //     if(props.customCheck) return props.customCheck(p);
    //     return p.format[props.type];
    // }
    // else{
    //     let edits = c.getEditRegions();
    //     if(edits){
    //         if(props.customCheck) return props.customCheck(edits.start.part as TB_Text); // <-- this uses edits.start.part because that's what the applyTextFormatting2 algorithm uses as the reference point
    //         return (edits.start.part as TB_Text).format[props.type];
    //     }
    // }

    // SIMPLER BUT LESS ACCURATE
    if(props.customCheck) return props.customCheck(p);
    return p.format[props.type];

    // return false;
});

function onToggle(v:boolean){
    if(props.customApply) props.customApply(v);
    else props.c.applyTextFormatting2([props.type]);
}

</script>

<template>
    <ToggleIconButton :icon :manual-control="true" :v="val" @on-toggle="v=>onToggle(v)"></ToggleIconButton>
</template>
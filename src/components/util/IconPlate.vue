<script setup lang="ts">
import { getAutoColor, getInvColor } from '@/themes/color_util';
import type { IconPlateData } from '../composables/dropdown';
import Icon from '../Icon.vue';
import { colorReg } from '@/themes/color_registry';
import { computed } from 'vue';

const props = defineProps<{
    icon:string;
    data:IconPlateData;
}>();

const style = computed(()=>{
    let s = {} as any;
    let d = props.data;

    if(d.outline) s.outline = "solid 1px var(--color-border)";

    s['--bg'] = d.autoBg && d.bg ? colorReg.get(d.bg) : d.bg;
    // s['--col'] = d.autoColor && d.bg ? getAutoColor(d.bg) : d.color;
    s['--col'] = d.autoColor && d.color ? colorReg.get(d.color) : d.color;

    return s;
});

const bgStyle = computed(()=>{
    let s = {} as any;
    let d = props.data;

    if(d.outline) s.outline = "solid 1px var(--color-border)";
    // if(d.outline) s.outline = "solid 1px hsl(from var(--bg) h s calc(l * 0.9))";

    return s;
});

</script>

<template>
    <div class="icon-plate" :style="style">
        <div class="icon-plate-bg" :style="bgStyle"></div>
        <Icon class="icon-plate-icon" :icon :fill="data.fill"></Icon>
    </div>
</template>

<style scoped>

.icon-plate{
    display:grid;
    place-items:center;
    position:relative;
    margin:0px 5px;
}
.icon-plate > *{
    /* position:absolute; */
}
.icon-plate-icon{
    position:relative;
    z-index:1;
    /* color:var(--color-accent); */
    color:var(--col,var(--color-text));
    /* color:var(--color-accent-contrast); */
}
.icon-plate-bg{
    position:absolute;
    /* width:150%; */
    width:130%;
    aspect-ratio:1;
    /* height:150%; */
    /* background-color:var(--darken); */
    /* background-color:var(--color-accent-soft); */
    /* background-color:var(--color-accent); */
    background-color:var(--bg);
    z-index:0;
    /* padding:13px; */
    border-radius:var(--radius);
}

</style>
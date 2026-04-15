<script setup lang="ts">
import type { ButtonSize, ButtonType } from '@/util';
import Icon from '../Icon.vue';


const props = defineProps<{
    icon:string;
    type?:ButtonType;
    size?:ButtonSize;
    fill?:boolean;
    noIcon?:boolean;
}>();

function onKeyDown(e:KeyboardEvent){
    if(e.key == "Enter" || e.key == " "){
        e.currentTarget?.dispatchEvent(new MouseEvent("mousedown",{
            button:0
        }));
    }
}

</script>

<template>
    <button :class="['icon-btn','type-'+props.type,'size-'+props.size,{'has-text':$slots.default}]" @keydown="onKeyDown">
        <slot v-if="$slots.extra" name="extra"></slot>
        <Icon v-if="!noIcon" :icon :fill></Icon>
        <div><slot></slot></div>
    </button>
</template>

<style scoped>

.icon{
    padding:0px;
    margin:0px;
    pointer-events:none;
}
.icon-btn{
    display:inline-block;
    width:max-content;
    height:2em;
    width:2em;
    display:flex;
    justify-content:center;
    align-items:center;
    transition:all 0.1s;
    -webkit-user-select:none;
    user-select:none;
}

.icon-btn.has-text{
    width:max-content;
    height:max-content;
    gap:3px;
}

.size-large{
    padding:18px;
}
.size-large .icon{
    font-size:20px;
}

</style>
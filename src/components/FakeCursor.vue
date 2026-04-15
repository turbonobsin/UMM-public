<script setup lang="ts">
import { Cursor, setMeasureText } from '@/util';
import { ref, watch } from 'vue';

const props = defineProps<{
    c:Cursor;
}>();

defineExpose({
    updatePos:()=>{
        let sel = getSelection();
        if(!sel || sel.rangeCount == 0) return;
        
        let range = sel.getRangeAt(0);
        let rect = range.getBoundingClientRect();

        console.log("updated cur pos:",rect.x,rect.y);
        
        x2.value = rect.x;
        y2.value = rect.y;
    }
})

let x2 = ref(props.c.x);
let y2 = ref(props.c.y);

</script>

<template>
    <div class="fake-cursor" :style="{left:`${props.c.x}px`,top:`${props.c.y}px`,height:`${props.c.fontSize}`}">
        
    </div>
</template>
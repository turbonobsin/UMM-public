<script setup lang="ts">
import type { OpenedFile } from '@/files/opened_files';
import type { Note } from '@/util';
import TestEditor from '../TestEditor.vue';
import { onDeactivated, onMounted, onUnmounted } from 'vue';
import { useFileStore } from '@/stores/files';

const fs = useFileStore();

const props = defineProps<{
    file:OpenedFile<Note>;
}>();

onMounted(()=>{
    props.file.data.mainInp?.focus(); // <-- probably not needed, hmm
    
    // DEBUG
    // if(window.total == undefined) window.total = 0;
    // window.total++;
    // console.warn(":: +++ NUM: "+window.total);
});
onUnmounted(()=>{
    // DEBUG
    // window.total--;
    // console.warn(":: --- NUM: "+window.total);
});

onDeactivated(()=>{
    console.error("deactivity");
    
});

</script>

<template>
    <div>
        <TestEditor color="var(--color-accent)" :note="file.data"></TestEditor>
    </div>
</template>
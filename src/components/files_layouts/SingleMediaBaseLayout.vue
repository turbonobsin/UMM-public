<script setup lang="ts">
import type { OpenedFile } from '@/files/opened_files';
import { onMounted, onUnmounted, ref } from 'vue';

const props = defineProps<{
    file:OpenedFile<void>;
}>();

const url = ref("/favicon.ico");
const loaded = ref(false);

onMounted(async ()=>{
    loaded.value = false;
    url.value = await props.file.ws.createFileURL(props.file.path);
    loaded.value = true;
});

onUnmounted(()=>{
    props.file.ws.revokeFileURL(props.file.path);
});

</script>

<template>
    <div class="view-cont">
        <slot :="props" :url :loaded></slot>
    </div>
</template>

<style scoped>

.view-cont{
    width:100%;
    height:100%;
    display:flex;
    justify-content:center;
    align-items:center;
}

.view-cont :deep(.item){
    max-width:100%;
    max-height:100%;
}

</style>
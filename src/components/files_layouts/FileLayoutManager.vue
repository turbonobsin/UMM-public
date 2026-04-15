<script setup lang="ts">
import { fileLayoutReg } from '@/file_layouts/file_layouts';
import { resolveFileName, resolvePath } from '@/file_system';
import type { OpenedFile } from '@/files/opened_files';
import { computed } from 'vue';

const props = defineProps<{
    file?:OpenedFile<any>;
}>();

const comp = computed(()=>{
    if(!props.file) return;
    const [name,ext] = resolveFileName(props.file.name);
    console.log(name,ext);
    let data = fileLayoutReg.get(ext);
    return data?.comp;
});

</script>

<template>
    <!-- <KeepAlive> -->
        <component v-if="comp" :is="comp" :file :key="file?.path ?? '123'"></component>
        <div v-else-if="file">File type not supported</div>
    <!-- </KeepAlive> -->
</template>
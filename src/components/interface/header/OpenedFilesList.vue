<script setup lang="ts">
import { useFileStore } from '@/stores/files';
import OpenedFileItem from './OpenedFileItem.vue';

const fs = useFileStore();

</script>

<template>
    <div class="opened-files-list">
        <OpenedFileItem v-for="(f,i) in fs.openedFiles" :f :i :key="f.path"></OpenedFileItem>
    </div>
</template>

<style scoped>

.opened-files-list{
    display:flex;
    gap:5px;
    align-self:stretch;
    margin:5px;
    overflow:auto;
    overflow-y:hidden;
    position:relative;
}

</style>
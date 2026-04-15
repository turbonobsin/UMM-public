<script setup lang="ts">
import type { OpenedFile } from '@/files/opened_files';
import SingleMediaBaseLayout from './SingleMediaBaseLayout.vue';

const props = defineProps<{
    file:OpenedFile<void>;
}>();

</script>

<template>
    <SingleMediaBaseLayout :file>
        <template #default="{url,loaded}">
            <img v-show="loaded" :src="url" alt="" class="item">
        </template>
    </SingleMediaBaseLayout>
</template>

<style scoped>

.item{
    object-fit:contain;
    width:100%;
    height:100%;
}

</style>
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
            <video v-show="loaded" :src="url" class="item" controls="true"></video>
        </template>
    </SingleMediaBaseLayout>
</template>
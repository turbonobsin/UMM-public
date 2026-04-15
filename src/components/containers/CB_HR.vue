<script setup lang="ts">
import { B_HR } from '@/util';
import BlockBase from '../BlockBase.vue';

const props = defineProps<{
    b:B_HR
}>();

</script>

<template>
    <BlockBase :b>
        <hr>
    </BlockBase>
</template>

<style scoped>

hr{
    border:none;
    border-bottom:solid 1px var(--color-border);
}
    
</style>
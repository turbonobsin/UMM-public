<script setup lang="ts">
import type { ContextTree } from '@/context_tree';

const props = defineProps<{
    ctx:ContextTree
}>();

</script>

<template>
    <div class="ctx-cont">
        <div :class="['item']" v-for="(item,k) in ctx._vals">
            <div>{{ k }}</div>
            <div>{{ item.v }}</div>
            <div>by: {{ item.by?.bid }}</div>
        </div>
    </div>
</template>

<style scoped>

.ctx-cont{
    position:fixed;
    z-index:20;
    right:10px;
    top:55px;
    width:250px;
    height:800px;
    background-color:var(--bg);
    border:solid 1px var(--border-card);
    /* background-color:red; */

    overflow:auto;
    overflow-x:hidden;
}

</style>
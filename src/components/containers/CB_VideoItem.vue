<script setup lang="ts">
import { B_VideoItem } from '@/util';
import BlockBase from '../BlockBase.vue';

const props = defineProps<{
    b:B_VideoItem
}>();

</script>

<template>
    <BlockBase :b>
        <div class="block block-list" @contextmenu.prevent="">
            <div v-for="item in b.list" :key="item.bid">
                <component :is="item.comp" :b="item"></component>
            </div>
        </div>
    </BlockBase>
</template>

<style scoped>


</style>
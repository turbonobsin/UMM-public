<script setup lang="ts">
import { B_List } from '@/util';
import BlockBase from '../BlockBase.vue';

const props = defineProps<{
    b:B_List
}>();

</script>

<template>
    <BlockBase :b>
        <div class="block block-list" @contextmenu.prevent="">
            <component :is="b.style == 'ordered' ? 'ol' : 'ul'">
                <div v-for="item in b.list" :key="item.bid">
                    <component :is="item instanceof B_List ? 'div' : 'li'"><component :is="item.comp" :b="item"></component></component>
                </div>
            </component>
        </div>
    </BlockBase>
</template>

<style scoped>

ul{
    margin:0px;
    padding-left:1.75em;
}

ul,
ol{
    border-left:solid 1px var(--border-card);
}

</style>
<script setup lang="ts">
import { B_List, B_TableCell } from '@/util';

const props = defineProps<{
    b:B_TableCell
}>();

</script>

<template>
    <td class="block block-table-cell" @contextmenu.prevent="" :data-bid="b.bid" data-ab data-b>
        <!-- <component :is="b.item.comp" :b="b.item" :key="b.item.bid" v-if="b.item"></component> -->
        <div v-for="item in b.list" :key="item.bid">
            <component :is="item.comp" :b="item"></component>
        </div>
    </td>
</template>

<style scoped>

.block-table-cell{
    /* border:solid 1px gray; */
    border:solid 1px var(--color-border-strong);
    padding:5px;

    width:1%;
    vertical-align:top;
    text-overflow:ellipsis;
    overflow:hidden;

    /* makes it so very, very long strings that can't break now just break */
    overflow-wrap:break-word;
}

</style>
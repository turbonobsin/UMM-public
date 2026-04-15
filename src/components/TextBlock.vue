<script setup lang="ts">
import { B_Text } from '@/util';
import BlockBase from '@/components/BlockBase.vue';

const props = defineProps<{
    b:B_Text
}>();
// <!-- <span>({{ props.b.parts.length }})</span> -->

</script>

<template>
    <BlockBase :b>
        <div class="block" @contextmenu.prevent="">
            <component v-for="part in props.b.parts" :is="part.comp" :b="part" :key="part.bid"></component>
            <!-- <component v-for="part in props.b.parts" :is="part.comp" :b="part" :key="(part instanceof B_TextPart ? part.pid : part.bid)"></component> -->
            <!-- <span v-if="props.b.parts.length == 1 && (props.b.parts[0] instanceof TB_Text) && props.b.parts[0].text == ''">_</span> -->
            <!-- <span v-if="props.b.parts.length == 0">_</span> -->
            <!-- <div v-for="line in props.b.lines">
                <component v-for="item in line" :is="item.part.comp" :b="item.part" :line="item"></component>
            </div> -->
        </div>
    </BlockBase>
</template>

<style scoped>


</style>
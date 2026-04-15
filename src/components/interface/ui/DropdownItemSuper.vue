<script setup lang="ts">
import type { DropdownItem } from '@/components/composables/dropdown';
import Icon from '@/components/Icon.vue';

const props = defineProps<{
    item:DropdownItem<void>;
}>();

</script>

<template>
    <slot name="icon"></slot>
    <slot name="label" v-if="!item.iconOnly"></slot>
    <Icon v-if="item.sub" icon="chevron_right" style="margin-left:auto"></Icon>
    <slot name="sub"></slot>
</template>

<style scoped>



</style>
<script setup lang="ts">
import IconButton from './IconButton.vue';

const props = defineProps<{
    icon:string;
    manualControl?:boolean;
    v?:boolean;
}>();

const model = defineModel<boolean>();
const emit = defineEmits<{
    onToggle:[v:boolean]
}>();

function toggle(){
    emit("onToggle",!model.value);
    if(props.manualControl) return;
    model.value = !model.value;
}

</script>

<template>
    <IconButton :icon :data-checked="v ?? model" @mousedown.left="toggle" :type="(v ?? model) ? 'accent' : 'transparent'"></IconButton>
</template>

<style scoped>



</style>
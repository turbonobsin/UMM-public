<script setup lang="ts">

const props = defineProps<{
    icon:string;
    fill?:boolean;
}>();

</script>

<template>
    <span :class="['icon','material-symbols-outlined',{fill,empty:icon == ''}]">{{ icon == '' ? 'circle' : icon }}</span>
</template>

<style scoped>

.icon{
    margin:0px;
    padding:0px;
    font-size:16px;
}
.fill{
    font-variation-settings:'FILL' 1;
}
.icon.empty{
    opacity:0;
}

</style>
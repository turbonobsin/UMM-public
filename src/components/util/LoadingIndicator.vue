<script setup lang="ts">
import DropdownItemBase from '@/DropdownItemBase.vue';

</script>

<template>
    <DropdownItemBase class="loading-indicator" :item="{noPointerEvents:true,type:'loading'}"></DropdownItemBase>
</template>

<style scoped>

.loading-indicator{
    animation-delay:0.2s;
    animation:Show 0.2s step-end;
    width:1em;
}

@keyframes Show{
    0%{
        opacity:0;
        display:none;
    }
    100%{
        opacity:1;
        display:block;
    }
}

</style>
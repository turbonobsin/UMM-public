<script setup lang="ts">
import Icon from '@/components/Icon.vue';
import type { IconData } from '@/file_icon_reg';


const props = defineProps<{
    data:IconData
}>();

</script>

<template>
    <div class="cont">
        <!-- <div class="bg"></div> -->
        <Icon :icon="data.icon" :style="{'--col':data.color}"></Icon>
    </div>
</template>

<style scoped>

.icon{
    display:flex;
}
.icon{
    position:relative;
}
.icon::before{
    /* content:""; */
    position:absolute;
    /* inset:-0.12em; */
    inset:0.05em;
    opacity:0.5;
    background-color:var(--col,transparent);
    z-index:-1;
    border-radius:7px;
}

</style>
<script setup lang="ts">
import { useFileStore } from '@/stores/files';


const fs = useFileStore();

const props = defineProps<{
    label:string;
    path:string;
    pathUp:string;
}>();

function goto(path:string){
    // console.warn("go to path:",path,props.pathUp);
    fs.gotoFolder(path);
}

</script>

<template>
    <div class="explorer-path-item" @mousedown.left="goto(path)">
        {{ label }}
    </div>
</template>

<style scoped>

.explorer-path-item{
    padding:5px;
    border-radius:var(--radius);
    color:var(--color-text-soft);
    flex-shrink:0;

    width:max-content;

    -webkit-user-select:none;
    user-select:none;
    cursor:pointer;
}
.explorer-path-item:hover{
    background-color:var(--color-bg-soft);
}
.explorer-path-item:active{
    background-color:var(--color-bg-mute);
}

</style>
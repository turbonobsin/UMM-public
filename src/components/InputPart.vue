<script setup lang="ts">

// const props = defineProps<{
//     b:B_TextPart
// }>();

function addTest(e:MouseEvent){
    
}

function onInput(e:Event){
    let ev = e as InputEvent;
    console.log(ev.data,ev.inputType);
}

</script>

<template>
    <input type="text" class="inp" @input="onInput">
</template>

<style scoped>

input.inp{
    display:block;
    margin:10px 0px;
}

</style>
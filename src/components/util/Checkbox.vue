<script setup lang="ts">

const props = defineProps<{
    name?:string;
    id?:string;
}>();

const model = defineModel<boolean>();

const emit = defineEmits<{
    input:[e:Event];
}>();

</script>

<template>
    <div class="checkbox">
        <input class="inp" type="checkbox" :="props" v-model="model" @input="emit('input',$event)">
    </div>
</template>

<style scoped>

.checkbox{
    width:1.5em;
    height:1.5em;
    display:flex;
    justify-content:center;
    align-items:center;
    border-radius:var(--radius);
    background-color:transparent;
    border:solid 1px var(--color-border);
}
.inp{
    width:100%;
    height:100%;
    background:none;
}
.inp:checked{
    background-color:var(--color-bg-mute);
}
.inp::checkmark{
    color:red;
}

</style>
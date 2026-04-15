<script setup lang="ts">
import { B_Toggle } from '@/util';
import BlockBase from '../BlockBase.vue';
import Icon from '../Icon.vue';
import IconButton from '../util/IconButton.vue';

const props = defineProps<{
    b:B_Toggle
}>();

function toggleOpen(){
    props.b.setOpened(!props.b.data.opened);
}

// ├
// └

/**
 * <!-- with custom junction icon -->
            <!-- <div v-else-if="b.opened" class="cont">
                <span class="icon-btn">├</span>
                <component :is="c.comp" :b="c" :key="c.bid"></component>
            </div> -->
 */

</script>

<template>
    <BlockBase :b>
        <div v-for="(c,i) in b.list">
            <div v-if="i == 0" class="cont">
                <IconButton :icon="!b.data.opened ? 'keyboard_arrow_right' : 'keyboard_arrow_down'" @mousedown="toggleOpen"></IconButton>
                <component :is="c.comp" :b="c" :key="c.bid"></component>
            </div>
            <component v-else-if="b.data.opened" :is="c.comp" :b="c" :key="c.bid"></component>
        </div>
    </BlockBase>
</template>

<style scoped>

.block-toggle{
    position:relative;
    padding-left:42px;
}

.icon-btn{
    /* position:absolute; */
    /* top:0px; */
    /* left:0px; */
    /* translate:-1em 0px; */
    translate:-10px 0px;
    font-size:2em;

    width:auto;
    height:auto;
    aspect-ratio:1;
    padding:7px;

    /* for use with custom junction icon */
    /* color: var(--color-text-mute);
    opacity: 0.5;
    font-size: 1em;
    font-weight: 1000; */
}

.cont{
    display:flex;
    align-items:center;
    /* margin-left:-1em; */
    margin-left:-30px;
}
    
</style>
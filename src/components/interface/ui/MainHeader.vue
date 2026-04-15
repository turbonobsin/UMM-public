<script setup lang="ts">
import IconButton from '@/components/util/IconButton.vue';
import Logo from './Logo.vue';
import WorkspaceSwitcher from '../header/WorkspaceSwitcher.vue';
import OpenedFilesList from '../header/OpenedFilesList.vue';
import { useFileStore } from '@/stores/files';
import type { OpenedFile } from '@/files/opened_files';
import { addFile, Note, setupDemo } from '@/util';
import { useGlobalStore } from '@/stores/global';
import ThemeSwitcher from '../header/ThemeSwitcher.vue';
import AccountSwitcher from '../header/AccountSwitcher.vue';

const fs = useFileStore();
const gs = useGlobalStore();

</script>

<template>
    <header>
        <Logo></Logo>
        <WorkspaceSwitcher></WorkspaceSwitcher>
        <div class="vr"></div>
        <div class="ops">
            <!-- <IconButton icon="add" @click="addFile(false)"></IconButton> -->
            <IconButton icon="add" @mousedown.left="addFile(true)" class="has-text">DEMO</IconButton>
        </div>
        <div class="vr"></div>
        <OpenedFilesList></OpenedFilesList>
        <ThemeSwitcher></ThemeSwitcher>
        <AccountSwitcher></AccountSwitcher>
    </header>
</template>

<style scoped>

header{
    display:grid;
    grid-template-columns:50px auto auto auto auto 1fr auto auto;
    align-items:center;
    gap:1em;
    /* height:42px; */
    height:48px;
    /* background-color:var(--color-bg-soft); */
    background-color:var(--color-bg);
    border-bottom:solid 1px var(--color-border);

    /* box-shadow:var(--shadow-bottom); */
    position:relative;
    z-index:4;

    /* background-color:var(--color-accent); */
    /* color:var(--color-accent-contrast); */

    /* padding-right:10px; */
    padding-right:5px;
}

.ops{
    display:flex;
    width:max-content;
    align-items:center;
    gap:10px;
}

</style>
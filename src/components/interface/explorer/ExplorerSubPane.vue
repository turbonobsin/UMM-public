<script setup lang="ts">
import { joinPath, resolvePath, type DirObj } from '@/file_system';
import type { ExplorerSubPaneType } from '@/util';
import ExplorerFileItem from './ExplorerFileItem.vue';
import IconButton from '@/components/util/IconButton.vue';
import { useFileStore } from '@/stores/files';
import DropdownItemBase from '@/DropdownItemBase.vue';
import LoadingIndicator from '@/components/util/LoadingIndicator.vue';

const fs = useFileStore();

const props = defineProps<{
    list:DirObj[];
    path:string;
    mode:ExplorerSubPaneType;
}>();

function goUpLevel(){
    let [folderPath] = resolvePath(props.path);
    fs.explorerPath = folderPath;
    if(fs.explorerMode == "double") fs.explorerRightPath = props.path;
}

</script>

<template>
    <div class="explorer-sub-pane">
        <div class="ops">
            <LoadingIndicator v-if="fs.explorerLoading" style="margin:0px"></LoadingIndicator>
            <IconButton icon="west" v-if="path != '' && mode == 'folders'" @mousedown.left="goUpLevel" class="b-back"></IconButton>
            <!-- <IconButton icon="sticker_add" style="margin-left:auto"></IconButton> -->
            <!-- <IconButton icon="create_new_folder"></IconButton> -->
        </div>
        <ExplorerFileItem v-for="item in list" :item :full-path="joinPath(path,item.name)"></ExplorerFileItem>
        <div v-if="list.length == 0 && !fs.explorerLoading" style="margin:10px">No files.</div>
    </div>
</template>

<style scoped>

.b-back{
    margin:5px;
    width:calc(100% - 10px); /* hacky but oh well for now */
}

.ops{
    display:flex;
    align-items:center;
    gap:5px;
}

.explorer-sub-pane{
    /* --w:180px; */
    width:var(--w);
    align-self:stretch;
    /* position:relative; */
    overflow:auto;
    overflow-x:hidden;
    background-color:var(--color-bg);
    height:100%;

    -webkit-user-select:none;
    user-select:none;

    /* display:flex; */
    /* grid-template-rows:auto 1fr; */
}

</style>
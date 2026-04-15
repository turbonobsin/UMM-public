<script setup lang="ts">
import { RouterLink, RouterView } from "vue-router"
import Header from "./components/Header.vue";
import { useGlobalStore } from "./stores/global";
import { onMounted, useTemplateRef } from "vue";
import Dropdown from "./components/Dropdown.vue";
import { ev } from "./util";
import MenuContainer from "./components/menus/MenuContainer.vue";

const gs = useGlobalStore();

const canvas = useTemplateRef("canvas");

onMounted(()=>{
	gs.selCan = canvas.value!;
	gs.selCtx = canvas.value?.getContext("2d")!;
});

// document.addEventListener("mousedown",e=>{
//     gs.contextMenu = undefined;
// });

function clearDD(e:MouseEvent){
    gs.contextMenu = undefined;
}

document.addEventListener("keydown",e=>{
    let k = e.key.toLowerCase();

    if(k == "escape"){
        if(gs.dropdowns.size){
            gs.closeDropdowns();
            e.stopPropagation();
        }
        else if(gs.menus.size){
            gs.closeAllMenus();
            e.stopPropagation();
        }
    }
});

</script>

<template>
    <div class="dropdown-hit" v-if="gs.contextMenu" @mousedown.self="clearDD" @contextmenu.prevent></div>
    <div class="dropdowns">
        <Dropdown :dd="gs.contextMenu"></Dropdown>
        <div v-for="dd in gs.dropdowns" style="position:absolute">
            <div class="dd-hit2" v-if="ev(dd.hitBg,true)" @contextmenu.prevent @mousedown.self="gs.closeDropdowns"></div>
            <Dropdown :dd></Dropdown>
        </div>
    </div>
    <div class="menus">
        <div v-for="m in gs.menus" style="position:absolute">
            <div class="dd-hit2" @contextmenu.prevent @mousedown.self="gs.closeMenu(m)"></div>
            <MenuContainer :menu="m"></MenuContainer>
        </div>
    </div>
	<!-- <Header></Header> -->
	<canvas ref="canvas" class="sel-canvas"></canvas>
	<RouterView></RouterView>
</template>

<style scoped>

.dropdown-hit{
    position:fixed;
    inset:0px;
    /* background-color:red; */
    z-index:6;
}
.dd-hit2{
    position:fixed;
    inset:0px;
    /* background-color:rgba(255,0,0,0.1); */
    z-index:6;
}

.dropdowns{
    position:fixed;
    top:0px;
    left:0px;
    z-index:101;
}
.menus{
    position:fixed;
    top:0px;
    left:0px;
    z-index:101;
}

.sel-canvas{
    position:fixed;
	inset:0px;
    pointer-events:none;
    z-index:1;
    width:100vw;
    height:100vh;
    /* background-color:rgba(255,0,0,0.075); */
    /* background-color:rgba(255,0,0,0.1); */
}

</style>

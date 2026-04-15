<script setup lang="ts">
import type { DropdownCont, DropdownItem } from '@/components/composables/dropdown';
import DropdownButton from '@/components/util/DropdownButton.vue';
import IconButton from '@/components/util/IconButton.vue';
import { useGlobalStore } from '@/stores/global';
import { getThemeMode, regTheme, switchTheme, themeMode, themeReg } from '@/themes/themes';
import { computed, markRaw } from 'vue';
import ThemeSwitcherItem from './ThemeSwitcherItem.vue';

const gs = useGlobalStore();

const props = defineProps<{

}>();

function getDD():DropdownCont{
    let list:DropdownItem<any>[] = [];

    let ids = Object.keys(themeReg);
    for(let i = 0; i < ids.length; i += 2){
        console.log("ROW",i);
        let row:DropdownItem<any> = {
            type:"multi",
            multiItems:[]
        };
        list.push(row);
        if(i != ids.length-2) list.push({
            type:"hr"
        });

        for(let j = i; j < i+2; j++){
            const data = themeReg[ids[j]];
            row.multiItems!.push({
                label:data.name,
                onclick:(item)=>{
                    switchTheme(data.id);
                },
                custom:data.id,
                comp:markRaw(ThemeSwitcherItem)
            });
            if(j == i) row.multiItems!.push({
                type:"vr"
            });
        }
    }
    
    return {
        x:0,
        y:0,
        hitBg:true,
        // list:Object.keys(themeReg).map(v=>{
        //     const data = themeReg[v];
        //     return {
        //         label:data.name,
        //         onclick:(item)=>{
        //             switchTheme(data.id);
        //         },
        //         custom:data.id,
        //         comp:markRaw(ThemeSwitcherItem)
        //     };
        // })
        list
    };
}

</script>

<template>
    <DropdownButton :dd="getDD()">
        <template #button="{open}">
            <IconButton class="theme-switcher" @mousedown.left="open" :icon="themeMode == 'dark' ? 'dark_mode' : 'light_mode'">Theme</IconButton>
        </template>
    </DropdownButton>
</template>

<style scoped>



</style>
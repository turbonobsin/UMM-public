<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue';
import type { DropdownCont } from './composables/dropdown';
import { ev, wait } from '@/util';
import DropdownItemBase from '@/DropdownItemBase.vue';

const props = defineProps<{
    dd?:DropdownCont
}>();

const dropdown = useTemplateRef("dropdown");
const useLeft = ref(false);

onMounted(()=>{
    // console.log("mount");
    // wait(250).then(()=>{
        // console.log("check",dropdown.value);
        if(dropdown.value){
            let tol = 10;
            let r = dropdown.value.getBoundingClientRect();
            // console.log('check',r.right,innerWidth-tol);
            if(r.right >= innerWidth-tol){
                if(false) useLeft.value = true;
                else{
                    let off = (innerWidth-tol) - r.right;
                    dropdown.value.style.translate = `${off}px 0px`;
                }
            }
        }
    // });
});

const style = computed(()=>{
    let s = {} as any;
    let d = props.dd;

    if(d?.x != undefined && d.y != undefined){
        s.left = `${d.x}px`;
        s.top = `${d.y}px`;

        s['max-height'] = (innerHeight-20-d.y)+"px";
    }

    if(d?.minWidth != undefined){
        s['min-width'] = d.minWidth;
    }

    return s;
});

</script>

<template>
    <div ref="dropdown" :class="['dropdown',{left:useLeft}]" v-if="dd" :style @contextmenu.prevent>
        <div class="items">
            <!-- <div v-for="item in ev(dd.list)"> -->
                <!-- <div v-if="item.type == 'multi'">
                    <DropdownItem v-else :item></DropdownItem>
                </div> -->
                <!-- <DropdownItem v-else :item></DropdownItem> -->
            <!-- </div> -->
            <DropdownItemBase v-for="item in ev(dd.list)" :item></DropdownItemBase>
        </div>
    </div>
</template>

<style scoped>

.dropdown{
    outline:solid 1px var(--color-border);
    border-radius:var(--radius);
    background-color:var(--color-bg-soft);
    color:var(--color-text);
    /* padding:3px; */
    padding:5px;
    min-width:270px;

    /*  */

    background-color:var(--color-bg);
    
    /*  */

    position:absolute;
    z-index:99;

    /* box-shadow:0px 5px 5px rgba(0,0,0,0.1), 0px 2px 1px rgba(0,0,0,0.1); */
    box-shadow:var(--shadow);

    animation:ShowDD 0.15s;

    overflow:auto;
    overflow-x:hidden;
}
.items{
    display:flex;
    flex-direction:column;
}
.dropdown.left{
    translate:-100% 0px;
}
.sub > .dropdown.left{
    translate:unset;
}

@keyframes ShowDD{
    0%{
        opacity:0;
        transform:translateY(-3px);
    }
    100%{
        opacity:1;
        transform:translateY(0px);
    }
}

</style>
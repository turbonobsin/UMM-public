<script setup lang="ts">
import { ev } from '@/util';
import type { Menu, MenuCtx, MenuFooterBtn } from '../composables/menu';
import Dropdown from '../Dropdown.vue';
import MenuLayoutCont from './MenuLayoutCont.vue';
import { computed, onMounted, useTemplateRef } from 'vue';
import type { DropdownCont } from '../composables/dropdown';
import IconButton from '../util/IconButton.vue';
import { gmx, gmy, useGlobalStore } from '@/stores/global';

const gs = useGlobalStore();

const props = defineProps<{
    menu:Menu;
}>();

const layout = computed(()=>{
    return ev(props.menu.layout);
});

const footerDD = computed(()=>{
    if(!props.menu.footer.dd) return;
    let dd:DropdownCont = {
        list:[
            {
                type:"multi",
                multiItems:props.menu.footer.dd
            }
        ]
    };
    return dd;
});

const menuCont = useTemplateRef("menu-cont");

onMounted(()=>{
    setTimeout(()=>{
        if(menuCont.value){
            const firstInput = menuCont.value.querySelector("input");
            firstInput?.focus();
        }
    },0);
});

const style = computed(()=>{
    let s = {} as any;
    let pos = props.menu.pos;

    if(pos.type == "mouse"){
        let x = gmx + (pos.dx ?? 0);
        let y = gmy + (pos.dy ?? 0);
        // let rx = 0;
        // let ry = 0;

        if(menuCont.value){
            // let r = menuCont.value.getBoundingClientRect();
            // console.log(r.width,r.height,menuCont.value.offsetWidth,menuCont.value.offsetHeight);
            let w = menuCont.value.offsetWidth;
            let h = menuCont.value.offsetHeight;

            let cLeft = x - w/2;
            let cRight = x + w/2;
            let cTop = y - h/2;
            let cBottom = y + h/2;

            let tol = 20;
            let left = tol;
            let right = innerWidth-tol;
            let top = tol;
            let bottom = innerHeight-tol;

            if(cLeft < left){
                x += (left-cLeft);
            }
            else if(cRight > right){
                x -= (cRight-right);
            }
            if(cTop < top){
                y += (top-cTop);
            }
            else if(cBottom > bottom){
                y -= (cBottom-bottom);
            }
        }

        // vvv - this is for if you want it to expand outward based on which quadrant it's in
        // if(x > innerWidth/2){
        //     rx = 100;
        // }
        // if(y > innerHeight/2){
        //     ry = 100;
        // }
        
        // s['--rx'] = rx+"%";
        // s['--ry'] = ry+"%";
        
        s['--x'] = x+"px";
        s['--y'] = y+"px";
    }
    else if(pos.type == "fixed"){
        s['--x'] = (pos.x)+"px";
        s['--y'] = (pos.y)+"px";
    }

    return s;
});

function getBtnStyle(btn:MenuFooterBtn){
    let s = {} as any;

    // if(btn.justifySelf) s['justify-self'] = btn.justifySelf;
    if(btn.marginRight) s['margin-right'] = btn.marginRight;
    if(btn.marginLeft) s['margin-left'] = btn.marginLeft;

    return s;
};

</script>

<template>
    <div :class="['menu-container','pos-'+menu.pos.type]" ref="menu-cont" :style>
        <div class="header">
            <h1 class="title">{{ menu.header.title }}</h1>
        </div>
        <div class="body" v-if="layout">
            <MenuLayoutCont :r="layout"></MenuLayoutCont>
        </div>
        <div class="footer">
            <Dropdown v-if="footerDD" :dd="footerDD"></Dropdown>
            <div v-else-if="menu.footer.btns" class="footer-btns">
                <IconButton @click="async ()=>{
                    let ctx:MenuCtx = {
                        dontCloseAfter:false
                    };
                    await btn.onclick(ctx);
                    // 

                    if(!ctx.dontCloseAfter) gs.closeMenu(props.menu);

                }" v-for="btn in menu.footer.btns" :style="getBtnStyle(btn)" :no-icon="!btn.icon" :icon="btn.icon ?? ''" :fill="btn.fill" :size="btn.size" :type="btn.type">{{ btn.label }}</IconButton>
            </div>
        </div>
    </div>
</template>

<style scoped>

.menu-container{
    min-width:300px;
    min-height:200px;
    position:fixed;
    left:50vw;
    top:calc(50vh - 84px);

    --rx:50%;
    --ry:50%;
    
    /* translate:calc(-1 * var(--rx)) calc(-1 * var(--ry)); */
    translate:-50% -50%;
    transform-origin:var(--rx) var(--ry);

    z-index:99;
    padding:10px;

    background-color:var(--color-bg);
    border:solid 1px var(--color-border);
    border-radius:calc(var(--radius) + 10px);
    box-shadow:var(--shadow);

    animation:ShowMenu 0.15s;

    display:grid;
    grid-template-rows:auto 1fr auto;
}
.pos-fixed{
    left:var(--x);
    top:var(--y);
}
.pos-mouse{
    left:var(--x);
    top:var(--y);
}
.pos-static{
    position:static !important;
    animation:none;
    translate:0px 0px;
    min-width:unset;
    min-height:unset;
    width:unset;
    height:unset;
    padding:0px;
    box-shadow:none;
    border-radius:none;
    border:none;
}
.pos-static .body{
    padding:0px;
}
.pos-static .header{
    display:none;
}

:deep(.dropdown){
    position:static;
}

h1,h2,h3,h4,h5,h6{
    margin:5px 0px;
}

.title{
    font-size:20px;
}

.header{

}
.body{
    padding-top:15px;
}
.footer{
    padding-top:30px;
}

.footer-btns{
    display:flex;
    justify-content:flex-end;
    gap:5px;
}

@keyframes ShowMenu{
    0%{
        opacity:0;
        /* transform:translateY(-3px); */
        transform:scale(0.9);
    }
    100%{
        opacity:1;
        /* transform:translateY(0px); */
        transform:scale(1);
    }
}

</style>
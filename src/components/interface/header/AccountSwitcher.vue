<script setup lang="ts">
import type { DropdownCont, DropdownItem } from '@/components/composables/dropdown';
import DropdownButton from '@/components/util/DropdownButton.vue';
import IconButton from '@/components/util/IconButton.vue';
import { useGlobalStore } from '@/stores/global';
import { getThemeMode, regTheme, switchTheme, themeMode, themeReg } from '@/themes/themes';
import { computed, markRaw, ref, type Ref } from 'vue';
import ThemeSwitcherItem from './ThemeSwitcherItem.vue';
import { getToken, getUsername, httpReq, openLoginMenu, openSignupMenu_refs, server_url, useNetworkStore } from '@/stores/network';
import type { Menu } from '@/components/composables/menu';

const gs = useGlobalStore();
const ns = useNetworkStore();

function getDD():DropdownCont{
    let list:DropdownItem<any>[] = [
        {
            label:()=>{
                // return ns.connected ? "Connected" : !ns.online ? "Offline" : ns.loggedIn ? "Offline (Logged In)" : "Logged Out";
                return ns.connected ? "Connected" : ns.loggedIn ? "Not Connected" : "Logged Out";
            },
            icon:"fiber_manual_record",
            iconPlate:()=>{
                if(ns.online){
                    return {
                        fill:true,
                        color:"green"
                    };
                }
                else return {
                    fill:true,
                    color:"red"
                };
            },
            noPointerEvents:true
        },
    ];

    if(ns.connected) list.push({
        icon:"person",
        iconPlate:{
            color:"currentColor"
        },
        label:()=>{
            return getUsername() ?? "(No username)";
        },
        classes:["italic-note"],
        noPointerEvents:true
    });

    list.push({
        type:"hr"
    });

    // if(!ns.online && ns.loggedIn) list.push({
    //     label:"Offline",
    //     noPointerEvents:true
    // });
    if(ns.loggedIn) list.push({
        label:"Logout",
        onclick(item, ctx) {
            ns.logout();
        },
    });
    // else if(ns.online){
    // else if(navigator.onLine){
    else{
        const username = ref("");
        const displayName = ref("");
        const password = ref("");
        
        list.push({
            type:"multi",
            multiItems:[
                {
                    label:"Login",
                    icon:"login",
                    onclick(item, ctx) {
                        openLoginMenu(username,displayName,password);
                    },
                },
                {
                    type:"vr"
                },
                {
                    label:"Signup",
                    icon:"checkbook",
                    onclick(item, ctx) {
                        openSignupMenu_refs(username,displayName,password);
                    },
                }
            ]
        });
    }
    if(!ns.connected){
        // list.push({
        //     classes:["italic-note"],
        //     label:"",
        //     noPointerEvents:true
        // });
        list.push({type:"hr"},{
            label:"Server URL",
            // icon:"add",
            icon:"wifi",
            onclick(item, ctx) {
                const url = prompt("Enter server url (including port):",server_url.value);
                if(!url){
                    ctx.closeAfter = false;
                    return;
                }

                // ctx.closeAfter = false;
                server_url.value = url;
                localStorage.setItem("__umm__server_url",url);
            },
        });
    }
    
    return {
        x:0,
        y:0,
        hitBg:true,
        list,
        minWidth:"200px"
    };
}

</script>

<template>
    <DropdownButton :dd="getDD()">
        <template #button="{open}">
            <div class="wrapper">
                <IconButton size="large" class="account-switcher" @mousedown.left="open" icon="person_apron">
                    <template #extra>
                        <!-- <div :class="['status',ns.connecting ? 'connecting' : ns.connected ? 'online' : 'offline']"></div> -->
                        <div :class="['status',ns.connected ? 'online' : 'offline']"></div>
                    </template>
                </IconButton>
            </div>
        </template>
    </DropdownButton>
</template>

<style scoped>

.wrapper{
    position:relative;
}

.status{
    --c:gray;
    position:absolute;
    right:5px;
    top:5px;
    z-index:1;
    pointer-events:none;

    border-radius:50%;
    width:5px;
    height:5px;
    background-color:var(--c);

    transition:background-color 0.1s;
}
.status.connecting{
    --c:gray;
}
.status.offline{
    --c:red;
}
.status.online{
    --c:green;
}

</style>
<script setup lang="ts">
import MenuContainer from '@/components/menus/MenuContainer.vue';
import SidePanelBase from './SidePanelBase.vue';
import { onMounted, ref, shallowRef, toRaw } from 'vue';
import type { Menu } from '@/components/composables/menu';
import LoadingIndicator from '@/components/util/LoadingIndicator.vue';
import { useGlobalStore } from '@/stores/global';
import { RemoteWorkspace } from '@/file_system';
import { getUsername, httpReq } from '@/stores/network';
import type { WorkspaceMeta } from '@/types/core_types';

const gs = useGlobalStore();

const name = ref("name");
const publicallyViewable = ref(false);
const publicallyEditable = ref(false);

const loaded = ref(false);

const data = ref<WorkspaceMeta>();

let gWs = shallowRef<RemoteWorkspace>();

// 

const shareUsername = ref("");


onMounted(async ()=>{
    const ws = gs.ws;
    if(!ws){
        alert("No workspace opened");
        return;
    }
    if(!(ws instanceof RemoteWorkspace)){
        alert("Workspace wasn't a Remote Workspace");
        return;
    }

    if(!ws.meta){
        alert("Workspace hasn't been properly opened yet");
        return;
    }

    gWs.value = ws; // <-- just for reference

    const res = await httpReq<{meta:WorkspaceMeta}>("GET","workspace/:uid/:wid/meta",{
        auth:true,
        params:{
            uid:getUsername(),
            wid:ws.meta.wid
        },
        retType:"json"
    });
    if(res?.ok && res.data){
        
        let m = res.data.meta;
        console.log("DATA",res?.data);

        if(m){
            name.value = m.name;
            publicallyViewable.value = m.perm.public?.view ?? false;
            publicallyEditable.value = m.perm.public?.edit ?? false;

            loaded.value = true;
        }
    }
});

const menu = ref<Menu>({
    header:{
        title:""
    },
    footer:{
        btns:[
            {
                label:"Save",
                type:"accent",
                onclick:async (ctx)=>{
                    if(!gWs || !gWs.value?.meta) return;
                    ctx.dontCloseAfter = true;

                    let customData = structuredClone(toRaw(gWs.value.meta));
                    customData.name = name.value;
                    customData.perm.public ??= {
                        edit:false,
                        view:false
                    };
                    customData.perm.public.view = publicallyViewable.value;
                    customData.perm.public.edit = publicallyEditable.value;
                    
                    const res = await httpReq("PATCH","workspace/:uid/:wid/meta",{
                        auth:true,
                        params:{
                            uid:getUsername(),
                            wid:gWs.value.meta.wid
                        },
                        body:{
                            custom:customData
                        },
                        retType:"json"
                    });
                    console.log(res?.ok,res?.data);
                    if(res?.ok && res.data){
                        // success
                        alert("Saved successfully");
                        gWs.value.meta = (res.data as any).meta;
                    }
                    else{
                        alert(`Failed to save changes: ${res?.status}: ${res?.text}`);
                    }
                },
            }
        ]
    },
    layout:{
        type:"list",
        dir:"v",
        list:[
            {
                type:"entry",
                label:"Workspace Name",
                inputType:"text",
                vModel:name
            },
            {
                type:"entry",
                label:"Publically Viewable",
                inputType:"checkbox",
                vModel:publicallyViewable
            },
            {
                type:"entry",
                label:"Publically Edtable",
                inputType:"checkbox",
                vModel:publicallyEditable
            }
        ]
    },
    pos:{type:"static"},
    size:{},
});

const menu2 = ref<Menu>({
    header:{title:""},
    pos:{type:"static"},
    size:{},
    layout:{
        type:"list",
        dir:"v",
        list:[
            {
                type:"entry",
                inputType:"text",
                label:"Username to share with",
                vModel:shareUsername
            }
        ]
    },
    footer:{
        btns:[
            {
                label:"Share",
                onclick(ctx) {
                    
                },
            }
        ]
    }
});


</script>

<template>
    <SidePanelBase>
        <template #title>
            Remote Workspace
        </template>
        <template #default>
            <LoadingIndicator v-if="!loaded"></LoadingIndicator>
            <MenuContainer v-if="loaded" :menu></MenuContainer>
            <hr>
            <!-- <MenuContainer v-if="loaded" :menu="menu2"></MenuContainer> -->
            <div class="share-cont">
                <h4>Share</h4>
                <div v-if="gWs?.meta">
                    <p class="label">Your Username: <span>{{ getUsername() }}</span></p>
                    <p class="label">Workspace ID: <span>{{ gWs.meta.wid }}</span></p>
                </div>
            </div>
        </template>
    </SidePanelBase>
</template>

<style scoped>

.label{
    font-size:14px;
}
.label > span{
    background-color:var(--darken);
    border-radius:var(--radius);
    padding:3px;
    float:right;
}

</style>
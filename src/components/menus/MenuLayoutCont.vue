<script setup lang="ts">
import { computed } from 'vue';
import type { ML_Region } from '../composables/menu';
import Dropdown from '../Dropdown.vue';
import Checkbox from '../util/Checkbox.vue';
import CheckboxToggle from '../util/CheckboxToggle.vue';

const props = defineProps<{
    r:ML_Region;
}>();

</script>

<template>
    <div>
        <component v-if="r.type == 'custom'" :is="r.comp" :="r.props"></component>
        <Dropdown v-else-if="r.type == 'dd'" :dd="r.dd"></Dropdown>
        <div v-else-if="r.type == 'box'" class="t-box">
            <MenuLayoutCont v-for="item in r.list" :r="item"></MenuLayoutCont>
        </div>
        <div v-else-if="r.type == 'list'" :class="['t-list','dir-'+r.dir]">
            <MenuLayoutCont v-for="item in r.list" :r="item"></MenuLayoutCont>
        </div>
        <div v-else-if="r.type == 'entry'" class="entry">
            <label for="">{{ r.label }}</label>
            <CheckboxToggle v-if="r.inputType == 'checkbox'" v-model="r.vModel as any"></CheckboxToggle>
            <input v-else :type="r.inputType" :placeholder="r.placeholder" v-model="r.vModel">
        </div>
    </div>
</template>

<style scoped>

.t-box{

}

/*  */

.t-list{

}
.t-list.dir-h{

}
.t-list.dir-v{
    
}

.entry{
    margin:5px 0px;
}
.entry label{
    font-size:12px;
    color:var(--color-text-mute);
    margin:5px 0px;
    margin-top:10px;
    display:block;
}
.entry input{
    display:block;
}

</style>
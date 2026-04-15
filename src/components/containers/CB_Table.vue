<script setup lang="ts">
import { B_Table, cursor } from '@/util';
import BlockBase from '../BlockBase.vue';
import { useDrag } from '../composables/drag';

const props = defineProps<{
    b:B_Table
}>();

function startColumnResize(index:number, e:MouseEvent) {
    const startWidth = props.b.columns[index].width;
    let elm = e.target as HTMLElement;

    useDrag({
        onStart(e){
            elm.classList.add("hold");
            console.log("start",elm);
        },
        onMove(ev, dx) {
            props.b.columns[index].width = Math.max(40, startWidth + dx);
        },
        onEnd(e){
            elm.classList.remove("hold");
            props.b.note?.applyAction("resize table column");
            cursor.startHA("edit-table");
            props.b.addModifyChangeSync();
        }
    }).handleMouseDown(e);
}

function getItem(x:number,y:number){
    let b = props.b;
    let ind = x + y * b.w;
    return b.getChildAt(ind);
}

</script>

<template>
    <BlockBase :b>
        <div class="block block-table" @contextmenu.prevent="">
            <div class="resize-overlay">
                <div class="table-resize-cell" v-for="(col,i) in b.columns" :style="{marginLeft:(col.width ?? 5)+'px'}">
                    <div class="col-resize-handle" @mousedown="startColumnResize(i,$event)"></div>
                </div>
            </div>
            <table class="table" v-if="b.list.length == b.w*b.h">
                <colgroup>
                    <col v-for="col in b.columns" :key="col.id" :style="{width:col.width+'px'}">
                </colgroup>
                <tbody>
                    <!-- <tr class="resize-row">
                        <td class="table-resize-cell" v-for="col in b.columns">
                            <div class="col-resize-handle"></div>
                        </td>
                    </tr> -->
                    <!-- <tr v-for="row in b.cells">
                        <component v-for="item in row" :is="item.comp" :b="item" :key="item.bid"></component>
                    </tr> -->
                    <tr v-for="(_,y) in b.h">
                        <component v-for="(_,x) in b.w" :is="getItem(x,y)?.comp" :b="getItem(x,y)" :key="getItem(x,y)?.bid"></component>
                        <!-- <td v-for="(_,x) in b.w">{{ x }}, {{ y }}</td> -->
                    </tr>
                </tbody>
            </table>
            <div v-else>
                <i>Table invalid</i>
            </div>
        </div>
    </BlockBase>
</template>

<style scoped>

.resize-overlay{
    position:absolute;
    width:100%;
    height:100%;
    display:flex;
}

/*  */

tbody{
    position:relative;
}
.resize-row{
    height:100%;
}
.table-resize-cell{
    position:relative;
    height:100%;
    width:0px;
    /* display:inline-block; */
}
.col-resize-handle{
    position:absolute;
    top:0px;
    right:-3px;
    width:6px;
    cursor:col-resize;
    height:100%;
    z-index:10;
    background-color:transparent;
    transition:background-color 0.2s;
    /* border-radius:2px; */
}
.col-resize-handle:hover,
.col-resize-handle.hold{
    background-color:var(--sel-bg);
}

/*  */

/* .block-table-cell{
    border:solid 1px var(--color-border);
    padding:5px;
} */

.table{
    /* width:100%; */
    /* width:157px; */
    /* this is so the columns don't auto resize */
    width:0px;
    table-layout:fixed;
    border-collapse:collapse;

    translate:-1px 0px; /* fixes collision issues where pressing up when below a table will skip to the top cell immediately on the left edge of table */
}

.block-table{
    position:relative;
    /* overflow-x:auto; */
}

</style>
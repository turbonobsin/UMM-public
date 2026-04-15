import "@/themes/themes";

import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

import "./file_layouts/file_layouts";

import "./stores/network";
import { db } from './db'
import { init } from './util'
await db.init();

// import "./history";

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

// import 'vue-virtual-scroller/dist/vue-virtual-scroller.css';
// import VueVirtualScroller from 'vue-virtual-scroller';

// app.use(VueVirtualScroller)

init();
import { createRouter, createWebHashHistory } from 'vue-router'

/**
 * 路由元信息的类型声明（⑤ 十项升级加的第一个 meta 用法）。
 * 不声明的话 `route.meta.bare` 是 unknown，App.vue 里的布尔判断在 vue-tsc 下
 * 要靠强转才过 —— 声明一次，读到它的地方字体/类型都对得上。
 */
declare module 'vue-router' {
  interface RouteMeta {
    /** 裸壳路由：App.vue 跳过三栏壳，只留壁纸 + 顶条 + 视图本身 */
    bare?: boolean
  }
}

// hash 模式：打包后走 file:// 协议，必须用 hash（history 模式会失效）
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {path:'/',redirect:'/learn'},
    {path:'/learn',name:'learn',component:()=>import('../math/Book.vue')},
    { path: '/memo', name: 'memo', component: () => import('../views/MemoView.vue') },
    { path: '/warehouse', name: 'warehouse', component: () => import('../views/WarehouseView.vue') },
    { path: '/settings', name: 'settings', component: () => import('../views/SettingsView.vue') },
    {path:'/:pathMatch(.*)*',redirect:'/learn'}
  ]
})
export default router

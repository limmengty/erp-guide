import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/noto-sans-khmer/wght.css'
import './assets/styles/tokens.css'
import './assets/styles/controls.css'
import './assets/styles/base.css'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { i18n, loadLocale } from './i18n'
import { router } from './router'

await loadLocale('en')
createApp(App).use(createPinia()).use(router).use(i18n).mount('#app')

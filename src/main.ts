import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import ToastService from 'primevue/toastservice'
import './assets/styles/global.css'
import 'primeicons/primeicons.css'

const app = createApp(App)
const pinia = createPinia()

app.use(PrimeVue, {
  ripple: true,
  theme: {
    preset: Aura
  }
})

app.use(ToastService)
app.use(router)
app.use(pinia)

app.mount('#app')

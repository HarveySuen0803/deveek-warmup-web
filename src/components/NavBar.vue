<template>
  <div class="navbar-container" :data-current-route="route.name">
    <Menubar :model="primaryMenuItems" class="navbar">
      <template #start>
        <div class="flex align-items-center gap-2">
          <Button 
            icon="pi pi-arrow-left" 
            text 
            :disabled="!canGoBack" 
            @click="goBack" 
            class="nav-button"
          />
          <Button 
            icon="pi pi-arrow-right" 
            text 
            :disabled="!canGoForward" 
            @click="goForward" 
            class="nav-button"
          />
        </div>
      </template>
      <template #end>
        <div class="secondary-menu">
          <template v-if="showSecondaryMenu">
            <Button 
              v-for="item in secondaryMenuItems" 
              :key="item.label"
              :label="item.label"
              text
              class="secondary-menu-item"
              :class="{ 'active': route.name === item.routeName }"
              @click="item.command"
            />
          </template>
        </div>
      </template>
    </Menubar>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import Menubar from 'primevue/menubar'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()
const spotId = computed(() => route.params.id as string)

// Navigation history
const history = ref<string[]>([])
const currentIndex = ref(-1)

// Watch route changes to update history
watch(() => route.fullPath, (newPath: string) => {
  if (currentIndex.value < history.value.length - 1) {
    // If we're not at the end of the history, remove all entries after current
    history.value = history.value.slice(0, currentIndex.value + 1)
  }
  history.value.push(newPath)
  currentIndex.value = history.value.length - 1
}, { immediate: true })

const canGoBack = computed(() => currentIndex.value > 0)
const canGoForward = computed(() => currentIndex.value < history.value.length - 1)

const goBack = () => {
  if (canGoBack.value) {
    currentIndex.value--
    router.push(history.value[currentIndex.value])
  }
}

const goForward = () => {
  if (canGoForward.value) {
    currentIndex.value++
    router.push(history.value[currentIndex.value])
  }
}

// Primary menu items (Home, Cache, Architecture)
const primaryMenuItems = computed(() => {
  return [
    {
      label: 'Home',
      icon: 'pi pi-home',
      command: () => router.push('/')
    },
    {
      label: 'Arch',
      icon: 'pi pi-sitemap',
      command: () => router.push('/architecture')
    },
    {
      label: 'Data',
      icon: 'pi pi-database',
      command: () => router.push('/data')
    }
  ]
})

// Show secondary menu only when on a spot-related page
const showSecondaryMenu = computed(() => {
  return route.path.includes('/detail/') || 
         route.path.includes('/rule-config-editor/') ||
         route.path.includes('/analysis-view/') ||
         route.path.includes('/log-view/') ||
         route.path.includes('/job-view/') ||
         route.path.includes('/data-view/')
})

// Secondary menu items
const secondaryMenuItems = computed(() => {
  return [
    {
      label: 'Analysis',
      routeName: 'analysis-view',
      command: () => router.push(`/analysis-view/${spotId.value}`)
    },
    {
      label: 'Log',
      routeName: 'log-view',
      command: () => router.push(`/log-view/${spotId.value}`)
    },
    {
      label: 'Job',
      routeName: 'job-view',
      command: () => router.push(`/job-view/${spotId.value}`)
    },
    {
      label: 'Data',
      routeName: 'data-view',
      command: () => router.push(`/data-view/${spotId.value}`)
    },
    {
      label: 'Rule',
      routeName: 'rule-config-editor',
      command: () => router.push(`/rule-config-editor/${spotId.value}`)
    }
  ]
})
</script>

<style scoped>
.navbar-container {
  display: flex;
  flex-direction: column;
  background: var(--surface-card);
  border-bottom: 1px solid var(--surface-border);
}

.navbar {
  border-radius: 0;
  border-top: none;
  border-left: none;
  border-right: none;
  padding: 0.5rem 1rem;
  position: sticky;
  top: 0;
  z-index: 50;
}

.nav-button {
  color: var(--text-color-secondary);
}

.nav-button:hover:not(:disabled) {
  color: var(--primary-color);
  background-color: var(--surface-hover);
}

.nav-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.secondary-menu {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.secondary-menu-item {
  color: var(--text-color-secondary);
  padding: 0.5rem;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.secondary-menu-item:hover {
  color: var(--primary-color);
  background-color: var(--surface-hover);
}

.secondary-menu-item.active {
  color: var(--primary-color);
  background-color: var(--surface-hover);
  font-weight: 600;
}

:deep(.p-menubar) {
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  border-radius: 0;
}

:deep(.p-menubar-root-list) {
  background: var(--surface-card);
}

:deep(.p-menubar-root-list > .p-menuitem) {
  margin: 0 0.5rem;
}

:deep(.p-menubar-root-list > .p-menuitem > .p-menuitem-link) {
  padding: 0.5rem;
  color: var(--text-color);
  border-radius: 4px;
  transition: all 0.2s ease;
}

:deep(.p-menubar-root-list > .p-menuitem > .p-menuitem-link:hover) {
  background: var(--surface-hover);
}

:deep(.p-menubar-root-list > .p-menuitem > .p-menuitem-link .p-menuitem-icon) {
  color: var(--text-color-secondary);
  margin-right: 0.5rem;
}

:deep(.p-menubar-root-list > .p-menuitem > .p-menuitem-link:hover .p-menuitem-icon) {
  color: var(--primary-color);
}

:deep(.p-menubar-root-list > .p-menuitem > .p-menuitem-link.router-link-active) {
  color: var(--primary-color);
  background: var(--surface-hover);
  font-weight: 600;
}

:deep(.p-menubar-root-list > .p-menuitem > .p-menuitem-link.router-link-active .p-menuitem-icon) {
  color: var(--primary-color);
}

/* Style for primary menu items based on current route */
/* Home is active when on Home, Detail, or Rule Config Editor */
[data-current-route="home"] :deep(.p-menubar-root-list > li:nth-child(1) > a),
[data-current-route="detail"] :deep(.p-menubar-root-list > li:nth-child(1) > a),
[data-current-route="rule-config-editor"] :deep(.p-menubar-root-list > li:nth-child(1) > a) {
  color: var(--primary-color);
  background: var(--surface-hover);
  font-weight: 600;
}

[data-current-route="home"] :deep(.p-menubar-root-list > li:nth-child(1) > a .p-menuitem-icon),
[data-current-route="detail"] :deep(.p-menubar-root-list > li:nth-child(1) > a .p-menuitem-icon),
[data-current-route="rule-config-editor"] :deep(.p-menubar-root-list > li:nth-child(1) > a .p-menuitem-icon) {
  color: var(--primary-color);
}

/* Cache is active when on Cache page */
[data-current-route="cache"] :deep(.p-menubar-root-list > li:nth-child(2) > a) {
  color: var(--primary-color);
  background: var(--surface-hover);
  font-weight: 600;
}

[data-current-route="cache"] :deep(.p-menubar-root-list > li:nth-child(2) > a .p-menuitem-icon) {
  color: var(--primary-color);
}

/* Architecture is active when on Architecture page */
[data-current-route="architecture"] :deep(.p-menubar-root-list > li:nth-child(3) > a) {
  color: var(--primary-color);
  background: var(--surface-hover);
  font-weight: 600;
}

[data-current-route="architecture"] :deep(.p-menubar-root-list > li:nth-child(3) > a .p-menuitem-icon) {
  color: var(--primary-color);
}
</style> 
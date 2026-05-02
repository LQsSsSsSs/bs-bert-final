<template>
  <div class="platform-shell" :class="{ 'platform-shell--collapsed': sidebarCollapsed }">
    <aside class="platform-shell__sidebar">
      <div class="brand">
        <span class="brand__badge"> BERT-PEFT </span>
        <h1 class="brand__title" :class="{ 'is-hidden': sidebarCollapsed }">系统层控制台</h1>
        <p class="brand__subtitle" :class="{ 'is-hidden': sidebarCollapsed }">Commercial Operations Console</p>
      </div>

      <nav class="nav-list" aria-label="Primary">
        <RouterLink
          v-for="item in appNavItems"
          :key="item.key"
          :to="item.path"
          class="nav-list__item"
          :class="{ 'nav-list__item--active': item.key === activeKey }"
        >
          <strong>{{ item.label }}</strong>
          <span class="nav-list__desc" :class="{ 'is-hidden': sidebarCollapsed }">{{ item.description }}</span>
        </RouterLink>
      </nav>

      <button
        class="sidebar-toggle"
        :title="sidebarCollapsed ? '展开导航栏' : '收起导航栏'"
        @click="toggleSidebar"
      >
        <span class="sidebar-toggle__icon">{{ sidebarCollapsed ? '⟩' : '⟨' }}</span>
        <span class="sidebar-toggle__text" :class="{ 'is-hidden': sidebarCollapsed }">{{ sidebarCollapsed ? '展开' : '收起' }}</span>
      </button>
    </aside>

    <div class="platform-shell__content">
      <header class="topbar">
        <div>
          <p class="topbar__eyebrow">{{ activeNav.label }}</p>
          <h2>{{ pageTitle }}</h2>
        </div>
        <div class="topbar__meta">
          <span>Environment</span>
          <strong>conda: cvss-bert-peft</strong>
        </div>
      </header>

      <main class="workspace">
        <RouterView v-slot="{ Component, route }">
          <Transition name="view-fade" mode="out-in">
            <component :is="Component" :key="route.fullPath" />
          </Transition>
        </RouterView>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { appNavItems, getNavByKey } from './navigation'

const route = useRoute()
const SIDEBAR_STATE_KEY = 'cvss_bert_sidebar_collapsed'
const sidebarCollapsed = ref(localStorage.getItem(SIDEBAR_STATE_KEY) === '1')

const activeKey = computed(() => String(route.name || 'overview'))
const activeNav = computed(() => getNavByKey(activeKey.value))
const pageTitle = computed(() => String(route.meta.title || activeNav.value.description))

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  localStorage.setItem(SIDEBAR_STATE_KEY, sidebarCollapsed.value ? '1' : '0')
}
</script>

<style scoped>
.platform-shell {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 288px minmax(0, 1fr);
  min-height: 100vh;
  transition: grid-template-columns 0.24s ease;
}

.platform-shell--collapsed {
  grid-template-columns: 90px minmax(0, 1fr);
}

.platform-shell__sidebar {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 28px 20px;
  border-right: 1px solid var(--line-soft);
  background: linear-gradient(180deg, rgba(14, 24, 32, 0.94), rgba(14, 24, 32, 0.8));
  backdrop-filter: blur(10px);
  transition: padding 0.24s ease;
}

.platform-shell--collapsed .platform-shell__sidebar {
  padding: 20px 12px;
}

.sidebar-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding: 8px 12px;
  border-radius: 999px;
  border: 1px solid rgba(150, 220, 248, 0.35);
  background: linear-gradient(120deg, rgba(38, 116, 148, 0.5), rgba(28, 80, 108, 0.55));
  color: #eaf7ff;
  cursor: pointer;
  transition: transform 0.2s ease, filter 0.2s ease;
}

.sidebar-toggle:hover {
  transform: translateY(-1px);
  filter: brightness(1.08);
}

.sidebar-toggle__icon {
  font-size: 14px;
  font-weight: 700;
}

.sidebar-toggle__text,
.brand__title,
.brand__subtitle,
.nav-list__desc {
  opacity: 1;
  transform: translateX(0);
  max-width: 220px;
  transition: opacity 0.2s ease, transform 0.22s ease, max-width 0.22s ease;
}

.sidebar-toggle__text {
  font-size: 12px;
}

.is-hidden {
  opacity: 0;
  transform: translateX(-4px);
  max-width: 0;
  overflow: hidden;
  white-space: nowrap;
}

.brand {
  display: grid;
  gap: 6px;
  margin-bottom: 28px;
}

.brand__badge {
  display: inline-flex;
  width: fit-content;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(202, 246, 255, 0.28);
  color: var(--brand-ink);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.brand h1 {
  margin: 0;
  color: #f8fcff;
  font-size: 24px;
  line-height: 1.1;
}

.brand p {
  margin: 0;
  color: rgba(212, 232, 244, 0.8);
  font-size: 12px;
}

.platform-shell--collapsed .brand {
  justify-items: center;
  margin-bottom: 20px;
}

.nav-list {
  display: grid;
  gap: 10px;
}

.nav-list__item {
  display: grid;
  gap: 2px;
  padding: 14px;
  border-radius: 14px;
  text-decoration: none;
  border: 1px solid transparent;
  color: rgba(231, 241, 248, 0.84);
  transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.nav-list__item strong {
  font-size: 14px;
}

.nav-list__item span {
  font-size: 12px;
  color: rgba(176, 207, 225, 0.86);
}

.platform-shell--collapsed .nav-list__item {
  padding: 12px 8px;
  justify-items: center;
  text-align: center;
}

.platform-shell--collapsed .nav-list__item strong {
  font-size: 12px;
}

.platform-shell--collapsed .sidebar-toggle {
  width: 100%;
  justify-content: center;
  padding: 8px 0;
}

.nav-list__item:hover {
  transform: translateX(3px);
  border-color: rgba(156, 218, 245, 0.24);
  background: rgba(156, 218, 245, 0.1);
}

.nav-list__item--active {
  border-color: rgba(120, 208, 248, 0.42);
  background: linear-gradient(125deg, rgba(68, 153, 190, 0.36), rgba(53, 111, 132, 0.25));
  box-shadow: 0 12px 28px rgba(2, 17, 31, 0.35);
}

.platform-shell__content {
  padding: 26px;
}

.topbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-end;
  margin-bottom: 20px;
}

.topbar__eyebrow {
  margin: 0 0 5px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 11px;
}

.topbar h2 {
  margin: 0;
  color: var(--text-strong);
  font-size: clamp(22px, 3.4vw, 32px);
}

.topbar__meta {
  display: grid;
  justify-items: end;
  gap: 3px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(250, 253, 255, 0.78);
}

.topbar__meta span {
  font-size: 11px;
  color: var(--text-muted);
}

.topbar__meta strong {
  color: var(--text-strong);
  font-size: 12px;
}

.workspace {
  display: grid;
  gap: 16px;
}

@media (max-width: 1100px) {
  .platform-shell,
  .platform-shell--collapsed {
    grid-template-columns: 1fr;
  }

  .platform-shell__sidebar {
    position: static;
    height: auto;
    border-right: 0;
    border-bottom: 1px solid var(--line-soft);
    padding: 18px;
  }

  .nav-list {
    grid-template-columns: repeat(5, minmax(128px, 1fr));
    overflow-x: auto;
    padding-bottom: 2px;
  }

  .nav-list__item {
    min-width: 128px;
  }

  .platform-shell__content {
    padding: 16px;
  }
}

@media (max-width: 720px) {
  .topbar {
    flex-direction: column;
    align-items: flex-start;
  }

  .topbar__meta {
    justify-items: start;
  }
}
</style>

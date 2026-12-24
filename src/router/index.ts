import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { companies } from '@/content'

const App = { render: () => null }

export const routes: RouteRecordRaw[] = [
  {
    path: `/:company(${companies.join('|')})/cases/:caseId/:step(\\d+)?`,
    name: 'case',
    component: App,
  },
  { path: '/people/:person/:caseId?/:step(\\d+)?', name: 'person', component: App },
  { path: '/rights/:doc?', name: 'rights', component: App },
  { path: '/:rest(.*)*', redirect: { name: 'case', params: { company: 'trade', caseId: 'order' } } },
]

// The address holds the whole state, and a hash address needs no server rule.
export const router = createRouter({ history: createWebHashHistory(), routes })

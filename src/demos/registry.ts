import type { ComponentType } from 'react'

type Loader = () => Promise<{ default: ComponentType }>

export const demoLoaders: Record<string, Loader> = {
  'ai-command-center': () => import('./command-center/CommandCenter'),
  'ai-agent-studio': () => import('./agent-studio/AgentStudio'),
  'automation-studio': () => import('./automation-studio/AutomationStudio'),
  'business-website': () => import('./business-site/BusinessSite'),
  'roblox-ui-showcase': () => import('./game-ui/GameUi'),
  'analytics-dashboard': () => import('./analytics/Analytics'),
  'developer-toolkit': () => import('./dev-toolkit/DevToolkit'),
  'design-gallery': () => import('./design-gallery/DesignGallery'),
}

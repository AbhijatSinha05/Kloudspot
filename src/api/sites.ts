import { apiRequest } from './client'
import type { Site } from './types'

/** Fetches all sites and their security zones available to the authenticated tenant. */
export function getSites(): Promise<Site[]> {
  return apiRequest<Site[]>('/api/sites', { method: 'GET' })
}

/** Fetches details for a single site by ID. */
export function getSiteById(id: string): Promise<Site> {
  return apiRequest<Site>(`/api/sites/${encodeURIComponent(id)}`, { method: 'GET' })
}

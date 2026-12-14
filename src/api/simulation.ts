import { ApiError, apiRequest } from './client'

/** Starts the backend live occupancy simulator, treating HTTP 409 as already running. */
export async function startSimulation(): Promise<{ message: string; alreadyRunning?: boolean }> {
  try {
    return await apiRequest<{ message: string }>('/api/sim/start', { method: 'GET' })
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      return { message: 'Simulation already running', alreadyRunning: true }
    }
    throw err
  }
}

/** Stops the backend live occupancy simulator, treating HTTP 409 as already stopped. */
export async function stopSimulation(): Promise<{ message: string; alreadyStopped?: boolean }> {
  try {
    return await apiRequest<{ message: string }>('/api/sim/stop', { method: 'GET' })
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      return { message: 'Simulation is not running', alreadyStopped: true }
    }
    throw err
  }
}

import apiClient from './client'
import { GraphData } from '../types'

export const graphApi = {
  // Generate graph from JSON data
  generateGraph: async (data: any): Promise<GraphData> => {
    const response = await apiClient.post('/api/graph', data)
    return response.data
  },
}


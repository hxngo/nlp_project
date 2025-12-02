import apiClient from './client'
import { BannerData } from '../types'

export const bannerApi = {
  // Generate banner from text
  generateBanner: async (text: string, style?: string): Promise<BannerData> => {
    const response = await apiClient.post('/api/banner', { text, style })
    return response.data
  },
}


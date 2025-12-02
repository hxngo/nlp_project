import apiClient from './client'
import { Job, JobOptions, PageInfo } from '../types'

export const jobsApi = {
  // Create new job
  createJob: async (file: File, options?: JobOptions): Promise<Job> => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('options', JSON.stringify(options || {}))

    const response = await apiClient.post('/api/jobs', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },

  // Get job by ID
  getJob: async (jobId: string): Promise<Job> => {
    const response = await apiClient.get(`/api/jobs/${jobId}`)
    return response.data
  },

  // List all jobs
  listJobs: async (limit = 20, offset = 0): Promise<Job[]> => {
    const response = await apiClient.get('/api/jobs', {
      params: { limit, offset },
    })
    return response.data
  },

  // Delete job
  deleteJob: async (jobId: string): Promise<void> => {
    await apiClient.delete(`/api/jobs/${jobId}`)
  },

  // Get job pages
  getJobPages: async (jobId: string): Promise<PageInfo[]> => {
    const response = await apiClient.get(`/api/jobs/${jobId}/pages`)
    return response.data
  },

  // Get page JSON
  getPageJson: async (jobId: string, pageNo: number): Promise<any> => {
    const response = await apiClient.get(`/api/jobs/${jobId}/pages/${pageNo}`)
    return response.data
  },

  // Get job results
  getJobResults: async (jobId: string): Promise<any> => {
    const response = await apiClient.get(`/api/jobs/${jobId}/results`)
    return response.data
  },
}


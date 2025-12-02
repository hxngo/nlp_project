import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export const analysisApi = {
  // 핵심 요인 분석
  getKeyFactors: async (jobId: string, top: number = 10) => {
    const response = await axios.get(`${API_BASE_URL}/api/analysis/key-factors`, {
      params: { job_id: jobId, top }
    })
    return response.data
  },

  // 중심성 분석
  getCentrality: async (jobId: string) => {
    const response = await axios.get(`${API_BASE_URL}/api/analysis/centrality`, {
      params: { job_id: jobId }
    })
    return response.data
  },

  // 커뮤니티 분석
  getCommunities: async (jobId: string) => {
    const response = await axios.get(`${API_BASE_URL}/api/analysis/communities`, {
      params: { job_id: jobId }
    })
    return response.data
  },

  // 경로 분석
  getPaths: async (jobId: string) => {
    const response = await axios.get(`${API_BASE_URL}/api/analysis/paths`, {
      params: { job_id: jobId }
    })
    return response.data
  },

  // 구조적 공백 분석
  getStructuralHoles: async (jobId: string, top: number = 10) => {
    const response = await axios.get(`${API_BASE_URL}/api/analysis/structural-holes`, {
      params: { job_id: jobId, top }
    })
    return response.data
  },

  // 시뮬레이션
  runSimulation: async (jobId: string, removeNodeId: string, targetNodeId: string) => {
    const response = await axios.get(`${API_BASE_URL}/api/analysis/simulation`, {
      params: { job_id: jobId, remove: removeNodeId, target: targetNodeId }
    })
    return response.data
  },

  // 전체 분석 내보내기
  exportAnalysis: async (jobId: string) => {
    const response = await axios.get(`${API_BASE_URL}/api/analysis/export`, {
      params: { job_id: jobId }
    })
    return response.data
  }
}


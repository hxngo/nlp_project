export interface JobOptions {
  dpi?: number
  pages?: string
  top_p?: number
  temperature?: number
}

export interface Job {
  job_id: string
  filename: string
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  options: JobOptions
  progress: number
  total_pages?: number
  error_message?: string
  created_at?: string
  updated_at?: string
  completed_at?: string
}

export interface PageInfo {
  page_no: number
  file_path: string
  url?: string
}

export interface GraphNode {
  id: string
  label: string
  type?: string
  properties?: Record<string, any>
}

export interface GraphLink {
  source: string
  target: string
  label?: string
  weight?: number
}

export interface GraphData {
  nodes: GraphNode[]
  links: GraphLink[]
  meta?: Record<string, any>
}

export interface BannerData {
  title: string
  body: string
  cta?: string
  color_palette?: Record<string, string>
}


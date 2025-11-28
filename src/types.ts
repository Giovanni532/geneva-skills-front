// Shared types that mirror backend payloads

export type Developer = {
  id: number
  first_name: string
  last_name: string
  email: string
  bio?: string
  experience_level: 'junior' | 'apprentice'
  created_at?: string
  skills?: { id: number; name: string }[]
  matchScore?: number
  matchedSkills?: { id: number; name: string }[]
}

export type Company = {
  id: number
  name: string
  email: string
  description?: string
  website?: string
  created_at?: string
}

export type Category = {
  id: number
  name: string
}

export type Project = {
  id: number
  company_id: number
  category_id: number
  title: string
  description: string
  is_open: 0 | 1
  created_at?: string
  updated_at?: string
  company_name?: string
  category_name?: string
  skills?: { id: number; name: string }[]
  keywords?: { id: number; label: string }[]
}

export type Message = {
  id: number
  sender_developer_id?: number | null
  sender_company_id?: number | null
  receiver_developer_id?: number | null
  receiver_company_id?: number | null
  project_id?: number | null
  application_id?: number | null
  subject: string
  body: string
  sent_at: string
  is_read: 0 | 1
}



import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import type { Message } from "@/types"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"

type ListResponse<T> = { items: T[] }

// Basic messaging: send and list by actor
export default function Messages() {
  const [items, setItems] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<{ developer_id?: number; company_id?: number; project_id?: number }>({})
  const [form, setForm] = useState<{
    sender_developer_id?: number; sender_company_id?: number;
    receiver_developer_id?: number; receiver_company_id?: number;
    project_id?: number; subject: string; body: string;
  }>({ subject: '', body: '' })

  async function load() {
    setLoading(true)
    const qs = new URLSearchParams()
    if (filters.developer_id) qs.set('developer_id', String(filters.developer_id))
    if (filters.company_id) qs.set('company_id', String(filters.company_id))
    if (filters.project_id) qs.set('project_id', String(filters.project_id))
    const res = await api.get<ListResponse<Message>>(`/api/messages?${qs.toString()}`)
    setItems(res.items)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function send() {
    await api.post<{ id: number }>('/api/messages', form)
    setForm({ subject: '', body: '' })
    await load()
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6">
      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Filtrer</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <input className="border rounded px-3 py-2" placeholder="developer_id"
                 onChange={e => setFilters(f => ({ ...f, developer_id: parseInt(e.target.value || '0', 10) || undefined }))} />
          <input className="border rounded px-3 py-2" placeholder="company_id"
                 onChange={e => setFilters(f => ({ ...f, company_id: parseInt(e.target.value || '0', 10) || undefined }))} />
          <input className="border rounded px-3 py-2" placeholder="project_id"
                 onChange={e => setFilters(f => ({ ...f, project_id: parseInt(e.target.value || '0', 10) || undefined }))} />
        </div>
        <Button onClick={load}>Recharger</Button>
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Envoyer un message</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <input className="border rounded px-3 py-2" placeholder="sender_company_id"
                 onChange={e => setForm(f => ({ ...f, sender_company_id: parseInt(e.target.value || '0', 10) || undefined }))} />
          <input className="border rounded px-3 py-2" placeholder="receiver_developer_id"
                 onChange={e => setForm(f => ({ ...f, receiver_developer_id: parseInt(e.target.value || '0', 10) || undefined }))} />
          <input className="border rounded px-3 py-2" placeholder="project_id"
                 onChange={e => setForm(f => ({ ...f, project_id: parseInt(e.target.value || '0', 10) || undefined }))} />
          <input className="border rounded px-3 py-2 sm:col-span-3" placeholder="Sujet"
                 value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
          <textarea className="border rounded px-3 py-2 sm:col-span-3" placeholder="Message"
                    value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
        </div>
        <Button onClick={send}>Envoyer</Button>
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Messages</h2>
        {loading ? <p className="text-muted-foreground">Chargement...</p> : (
          <ul className="grid gap-2">
            {items.map(m => (
              <li key={m.id} className="border rounded p-3">
                <div className="text-sm text-muted-foreground">#{m.id} • {new Date(m.sent_at).toLocaleString()}</div>
                <div className="font-medium">{m.subject}</div>
                <p>{m.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </motion.div>
  )
}



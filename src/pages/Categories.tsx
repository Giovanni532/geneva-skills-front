import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import type { Category } from "@/types"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"

type ListResponse<T> = { items: T[] }

// Categories CRUD minimal (list + create + delete)
export default function Categories() {
  const [items, setItems] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')

  async function load() {
    setLoading(true)
    const res = await api.get<ListResponse<Category>>('/api/categories')
    setItems(res.items)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function createCategory() {
    await api.post<{ id: number }>('/api/categories', { name })
    setName('')
    await load()
  }
  async function remove(id: number) {
    await api.delete(`/api/categories/${id}`)
    await load()
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6">
      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Ajouter une catégorie</h2>
        <div className="flex gap-2">
          <input className="border rounded px-3 py-2" placeholder="Nom"
                 value={name} onChange={e => setName(e.target.value)} />
          <Button onClick={createCategory}>Ajouter</Button>
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Catégories</h2>
        {loading ? <p className="text-muted-foreground">Chargement...</p> : (
          <ul className="grid gap-2">
            {items.map(cat => (
              <li key={cat.id} className="border rounded p-3 flex justify-between">
                <span>{cat.name}</span>
                <Button variant="destructive" onClick={() => remove(cat.id)}>Supprimer</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </motion.div>
  )
}



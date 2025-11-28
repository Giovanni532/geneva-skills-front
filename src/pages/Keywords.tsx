import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { motion } from "framer-motion"

type Keyword = { id: number; label: string }
type ListResponse<T> = { items: T[] }

export default function Keywords() {
  const [items, setItems] = useState<Keyword[]>([])
  const [label, setLabel] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const res = await api.get<ListResponse<Keyword>>('/api/keywords')
    setItems(res.items)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function add() {
    await api.post('/api/keywords', { label })
    setLabel('')
    await load()
  }
  async function remove(id: number) {
    await api.delete(`/api/keywords/${id}`)
    await load()
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Ajouter un mot-clé</CardTitle>
          <CardDescription>Mots-clés pour catégoriser projets et profils</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Input placeholder="Label" value={label} onChange={e => setLabel(e.target.value)} />
          <Button onClick={add}>Ajouter</Button>
        </CardContent>
      </Card>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Mots-clés</h2>
        {loading ? <p className="text-muted-foreground">Chargement...</p> : (
          <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {items.map(k => (
              <li key={k.id} className="border rounded p-3 flex justify-between">
                <span>{k.label}</span>
                <Button variant="destructive" size="sm" onClick={() => remove(k.id)}>Supprimer</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </motion.div>
  )
}



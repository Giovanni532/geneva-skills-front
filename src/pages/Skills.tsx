import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { motion } from "framer-motion"

type Skill = { id: number; name: string }
type ListResponse<T> = { items: T[] }

export default function Skills() {
  const [items, setItems] = useState<Skill[]>([])
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const res = await api.get<ListResponse<Skill>>('/api/skills')
    setItems(res.items)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function add() {
    await api.post('/api/skills', { name })
    setName('')
    await load()
  }
  async function remove(id: number) {
    await api.delete(`/api/skills/${id}`)
    await load()
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Ajouter une compétence</CardTitle>
          <CardDescription>Gestion centralisée des skills</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Input placeholder="Nom" value={name} onChange={e => setName(e.target.value)} />
          <Button onClick={add}>Ajouter</Button>
        </CardContent>
      </Card>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Compétences</h2>
        {loading ? <p className="text-muted-foreground">Chargement...</p> : (
          <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {items.map(s => (
              <li key={s.id} className="border rounded p-3 flex justify-between">
                <span>{s.name}</span>
                <Button variant="destructive" size="sm" onClick={() => remove(s.id)}>Supprimer</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </motion.div>
  )
}



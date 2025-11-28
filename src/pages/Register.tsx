import { useState } from "react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { motion } from "framer-motion"

// Registration page for Developer and Company
export default function Register() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6 md:grid-cols-2">
      <RegisterDeveloper />
      <RegisterCompany />
    </motion.div>
  )
}

function RegisterDeveloper() {
  const [form, setForm] = useState<any>({
    first_name: "", last_name: "", email: "", password_hash: "", bio: "", experience_level: "junior", skill_ids: []
  })

  async function submit() {
    await api.post('/api/developers', form)
    setForm({ first_name: "", last_name: "", email: "", password_hash: "", bio: "", experience_level: "junior", skill_ids: [] })
    alert('Développeur inscrit')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Inscription développeur</CardTitle>
        <CardDescription>Crée ton profil</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2">
        <Input placeholder="Prénom" value={form.first_name} onChange={e => setForm((f: any) => ({ ...f, first_name: e.target.value }))} />
        <Input placeholder="Nom" value={form.last_name} onChange={e => setForm((f: any) => ({ ...f, last_name: e.target.value }))} />
        <Input placeholder="Email" value={form.email} onChange={e => setForm((f: any) => ({ ...f, email: e.target.value }))} />
        <Input placeholder="Mot de passe (hash ou placeholder)" value={form.password_hash} onChange={e => setForm((f: any) => ({ ...f, password_hash: e.target.value }))} />
        <select className="border rounded px-3 py-2" value={form.experience_level} onChange={e => setForm((f: any) => ({ ...f, experience_level: e.target.value }))}>
          <option value="junior">junior</option>
          <option value="apprentice">apprentice</option>
        </select>
        <Textarea placeholder="Bio" value={form.bio} onChange={e => setForm((f: any) => ({ ...f, bio: e.target.value }))} />
        <Button onClick={submit}>Inscription</Button>
      </CardContent>
    </Card>
  )
}

function RegisterCompany() {
  const [form, setForm] = useState<any>({
    name: "", email: "", password_hash: "", description: "", website: ""
  })

  async function submit() {
    await api.post('/api/companies', form)
    setForm({ name: "", email: "", password_hash: "", description: "", website: "" })
    alert('Entreprise inscrite')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Inscription entreprise</CardTitle>
        <CardDescription>Crée votre compte entreprise</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2">
        <Input placeholder="Nom" value={form.name} onChange={e => setForm((f: any) => ({ ...f, name: e.target.value }))} />
        <Input placeholder="Email" value={form.email} onChange={e => setForm((f: any) => ({ ...f, email: e.target.value }))} />
        <Input placeholder="Mot de passe (hash ou placeholder)" value={form.password_hash} onChange={e => setForm((f: any) => ({ ...f, password_hash: e.target.value }))} />
        <Input placeholder="Site web" value={form.website} onChange={e => setForm((f: any) => ({ ...f, website: e.target.value }))} />
        <Textarea placeholder="Description" value={form.description} onChange={e => setForm((f: any) => ({ ...f, description: e.target.value }))} />
        <Button onClick={submit}>Inscription</Button>
      </CardContent>
    </Card>
  )
}



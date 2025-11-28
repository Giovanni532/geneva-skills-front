import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import type { Project, Developer } from "@/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { motion } from "framer-motion"
import { User2, Building2, Code, Tag } from "lucide-react"
import { SkillBadge } from "@/components/SkillBadge"
import { KeywordBadge } from "@/components/KeywordBadge"

type ListResponse<T> = { items: T[] }

// Unified search for projects and developers by query + ids
export default function Search() {
  const [q, setQ] = useState('')
  const [skillIds, setSkillIds] = useState<string>('')
  const [keywordIds, setKeywordIds] = useState<string>('')
  const [projects, setProjects] = useState<Project[]>([])
  const [developers, setDevelopers] = useState<Developer[]>([])
  const [loading, setLoading] = useState(false)

  function serializeIds(csv: string) {
    return csv.split(',').map(s => s.trim()).filter(Boolean).join(',')
  }

  async function runSearch() {
    setLoading(true)
    const [p, d] = await Promise.all([
      api.get<ListResponse<Project>>(`/api/search/projects?q=${encodeURIComponent(q)}&skill_ids=${encodeURIComponent(serializeIds(skillIds))}&keyword_ids=${encodeURIComponent(serializeIds(keywordIds))}`),
      api.get<ListResponse<Developer>>(`/api/search/developers?q=${encodeURIComponent(q)}&skill_ids=${encodeURIComponent(serializeIds(skillIds))}`),
    ])
    setProjects(p.items)
    setDevelopers(d.items)
    setLoading(false)
  }

  useEffect(() => {
    // initial search
    runSearch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6">
      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Recherche</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <input className="border rounded px-3 py-2" placeholder="Mots-clés (q)"
                 value={q} onChange={e => setQ(e.target.value)} />
          <input className="border rounded px-3 py-2" placeholder="Skills IDs (ex: 4,5,7)"
                 value={skillIds} onChange={e => setSkillIds(e.target.value)} />
          <input className="border rounded px-3 py-2" placeholder="Keyword IDs (ex: 1,2)"
                 value={keywordIds} onChange={e => setKeywordIds(e.target.value)} />
        </div>
        <div>
          <Button onClick={runSearch}>Rechercher</Button>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-pink-600" />
          <h2 className="text-lg font-semibold">Projets ({projects.length})</h2>
        </div>
        {loading ? (
          <p className="text-muted-foreground">Recherche...</p>
        ) : projects.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun projet trouvé</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {projects.map(p => (
              <Card key={p.id} className="bg-white border-0">
                <CardHeader>
                  <CardTitle className="text-base">{p.title}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {p.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {p.skills && p.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {p.skills.slice(0, 4).map(skill => (
                        <SkillBadge key={skill.id} name={skill.name} />
                      ))}
                      {p.skills.length > 4 && (
                        <Badge variant="secondary" className="text-xs bg-gray-100 text-gray-600">
                          +{p.skills.length - 4}
                        </Badge>
                      )}
                    </div>
                  )}
                  {p.keywords && p.keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {p.keywords.map(kw => (
                        <KeywordBadge key={kw.id} label={kw.label} />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <User2 className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold">Développeurs ({developers.length})</h2>
        </div>
        {loading ? (
          <p className="text-muted-foreground">Recherche...</p>
        ) : developers.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun développeur trouvé</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {developers.map(d => (
              <Card key={d.id} className="bg-white border-0">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <CardTitle className="text-base">
                        {d.first_name} {d.last_name}
                      </CardTitle>
                      <CardDescription className="text-sm">
                        {d.email}
                      </CardDescription>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 flex-shrink-0">
                      <User2 className="h-5 w-5 text-blue-600" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Badge
                    variant={d.experience_level === 'junior' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {d.experience_level === 'junior' ? 'Junior' : 'Apprenti'}
                  </Badge>

                  {d.bio && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {d.bio}
                    </p>
                  )}

                  {d.skills && d.skills.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Code className="h-3.5 w-3.5" />
                        <span>Compétences</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {d.skills.slice(0, 5).map(skill => (
                          <SkillBadge
                            key={skill.id}
                            name={skill.name}
                          />
                        ))}
                        {d.skills.length > 5 && (
                          <Badge variant="outline" className="text-xs font-normal bg-gray-100 text-gray-600">
                            +{d.skills.length - 5}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  )
}



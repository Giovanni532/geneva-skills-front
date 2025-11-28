import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store/auth"
import { User2, Building2, Sparkles, ArrowLeft } from "lucide-react"
import { useNavigate, useSearchParams } from "react-router-dom"

// Page d'authentification style Apple
// Étape 1: Choix du rôle (développeur/entreprise)
// Étape 2: Formulaire d'inscription OU connexion
export default function Auth() {
  const [searchParams] = useSearchParams()
  const mode = searchParams.get("mode") // "signin" ou "signup"

  const [step, setStep] = useState<"choose" | "register" | "login">(
    mode === "signin" ? "login" : "choose"
  )
  const [role, setRole] = useState<"developer" | "company" | null>(null)

  // Mettre à jour l'état quand les params changent
  useEffect(() => {
    if (mode === "signin") {
      setStep("login")
    } else if (mode === "signup") {
      setStep("choose")
    }
  }, [mode])

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-white/80">
      {/* Background gradients Apple-style */}
      <div className="pointer-events-none absolute inset-0 apple-gradient" />
      <div className="pointer-events-none absolute top-0 right-0 h-[500px] w-[500px] rounded-full bg-primary/5 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-[400px] w-[400px] rounded-full bg-pink-500/5 blur-3xl" />

      <div className="relative w-full max-w-6xl px-4 py-12">
        <AnimatePresence mode="wait">
          {step === "choose" && (
            <motion.div
              key="choose"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
            >
              <ChooseRoleStep
                onChoose={(r) => {
                  setRole(r)
                  setStep("register")
                }}
                onLogin={() => setStep("login")}
              />
            </motion.div>
          )}

          {step === "register" && role && (
            <motion.div
              key="register"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="grid gap-8 md:grid-cols-[1fr_1.2fr]"
            >
              <BrandPanel />
              <Card className="bg-white border-0">
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setStep("choose")}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex items-center gap-2">
                      {role === "developer" ? (
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
                          <User2 className="h-5 w-5 text-blue-600" />
                        </div>
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/10">
                          <Building2 className="h-5 w-5 text-pink-600" />
                        </div>
                      )}
                    </div>
                  </div>
                  <CardTitle className="text-3xl font-semibold tracking-tight">
                    {role === "developer" ? "Créer mon profil développeur" : "Créer mon compte entreprise"}
                  </CardTitle>
                  <CardDescription className="text-base">
                    Remplissez les informations ci-dessous pour commencer.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {role === "developer" ? (
                    <RegisterDeveloper onSwitchToLogin={() => setStep("login")} />
                  ) : (
                    <RegisterCompany onSwitchToLogin={() => setStep("login")} />
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === "login" && (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="grid gap-8 md:grid-cols-[1fr_1.2fr]"
            >
              <BrandPanel />
              <Card className="bg-white border-0">
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setStep("choose")}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                  </div>
                  <CardTitle className="text-3xl font-semibold tracking-tight">
                    Connexion
                  </CardTitle>
                  <CardDescription className="text-base">
                    Accédez à votre espace Geneva Skills.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <LoginForm onSwitchToRegister={() => setStep("choose")} />
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function ChooseRoleStep({ onChoose, onLogin }: {
  onChoose: (role: "developer" | "company") => void
  onLogin: () => void
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="text-center space-y-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
          className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-pink-500/10 mb-4"
        >
          <Sparkles className="h-8 w-8 text-pink-600" />
        </motion.div>
        <h1 className="text-5xl md:text-6xl font-semibold tracking-tight">
          Je suis...
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Choisissez votre profil pour accéder à une expérience sur mesure
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mt-12">
        <motion.div
          whileHover={{ y: -4 }}
          whileTap={{ scale: 0.98 }}
          transition={{ type: "spring", stiffness: 400 }}
          className="h-full"
        >
          <button
            onClick={() => onChoose("developer")}
            className="w-full text-left h-full"
          >
            <Card className="cursor-pointer glass border-0 apple-card-hover h-full flex flex-col">
              <CardHeader className="space-y-4 flex-1">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10">
                  <User2 className="h-7 w-7 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-semibold mb-2">
                    Un développeur
                  </CardTitle>
                  <CardDescription className="text-base">
                    Je souhaite développer mes compétences en contribuant à des projets concrets et enrichir mon portfolio.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>✓ Accès aux projets de formation</li>
                  <li>✓ Portfolio en ligne</li>
                  <li>✓ Mentorat et accompagnement</li>
                </ul>
              </CardContent>
            </Card>
          </button>
        </motion.div>

        <motion.div
          whileHover={{ y: -4 }}
          whileTap={{ scale: 0.98 }}
          transition={{ type: "spring", stiffness: 400 }}
          className="h-full"
        >
          <button
            onClick={() => onChoose("company")}
            className="w-full text-left h-full"
          >
            <Card className="cursor-pointer glass border-0 apple-card-hover h-full flex flex-col">
              <CardHeader className="space-y-4 flex-1">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-500/10">
                  <Building2 className="h-7 w-7 text-pink-600" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-semibold mb-2">
                    Une entreprise
                  </CardTitle>
                  <CardDescription className="text-base">
                    Je recherche des talents juniors motivés pour contribuer à mes projets et les former.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>✓ Publier des projets</li>
                  <li>✓ Recruter des juniors</li>
                  <li>✓ Gestion simplifiée</li>
                </ul>
              </CardContent>
            </Card>
          </button>
        </motion.div>
      </div>

      <div className="text-center pt-6">
        <p className="text-sm text-muted-foreground">
          Vous avez déjà un compte ?{" "}
          <button
            onClick={onLogin}
            className="font-medium text-primary hover:underline underline-offset-4 cursor-pointer"
          >
            Se connecter
          </button>
        </p>
      </div>
    </div>
  )
}

function BrandPanel() {
  return (
    <Card className="bg-white border-0 overflow-hidden relative">
      <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-pink-500/20 blur-3xl" />
      <CardHeader className="relative space-y-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-pink-500/10">
          <Sparkles className="h-6 w-6 text-pink-600" />
        </div>
        <CardTitle className="text-4xl font-semibold tracking-tight">
          Geneva Skills
        </CardTitle>
        <CardDescription className="text-lg">
          La plateforme qui connecte talents juniors et projets concrets.
        </CardDescription>
      </CardHeader>
      <CardContent className="relative space-y-6">
        <div className="space-y-4">
          <FeatureItem
            title="Portfolio vivant"
            description="Construisez votre expérience sur des projets réels"
          />
          <FeatureItem
            title="Talents motivés"
            description="Recrutez des développeurs juniors encadrés"
          />
          <FeatureItem
            title="Interface moderne"
            description="Une expérience utilisateur fluide et élégante"
          />
        </div>
      </CardContent>
    </Card>
  )
}

function FeatureItem({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex gap-3">
      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 flex-shrink-0 mt-0.5">
        <div className="h-2 w-2 rounded-full bg-primary" />
      </div>
      <div>
        <h4 className="font-medium mb-1">{title}</h4>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}


function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
    </div>
  )
}

function LoginForm({ onSwitchToRegister }: { onSwitchToRegister: () => void }) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const setSession = useAuthStore((s) => s.setSession)
  const navigate = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // Le backend détecte automatiquement si c'est un dev ou une entreprise
      const data: any = await api.post("/api/login", { email, password })

      if (data?.user) {
        setSession({ role: data.user.role, user: data.user })
        navigate("/")
      } else {
        setError("Erreur lors de la connexion")
      }
    } catch (err: any) {
      setError(err?.error || "Email ou mot de passe incorrect")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="space-y-4">
        <Field label="Email">
          <Input
            type="email"
            placeholder="votre@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 apple-input-focus"
            required
          />
        </Field>
        <Field label="Mot de passe">
          <Input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 apple-input-focus"
            required
          />
        </Field>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </motion.div>
      )}

      <div className="space-y-4">
        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 text-base font-medium bg-gradient-to-r from-blue-600 to-pink-600 text-white hover:opacity-90"
          size="lg"
        >
          {loading ? "Connexion en cours..." : "Se connecter"}
        </Button>

        <div className="text-center">
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Pas encore de compte ?{" "}
            <span className="font-medium text-primary cursor-pointer">Créer un compte</span>
          </button>
        </div>
      </div>
    </form>
  )
}

function RegisterDeveloper({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    bio: "",
    experience_level: "junior",
    skill_ids: [],
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const setSession = useAuthStore((s) => s.setSession)
  const navigate = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // Inscription : retourne { id: X }
      const data: any = await api.post("/api/developers", form)

      if (data?.id) {
        // Connexion automatique après inscription, retourne { user }
        const loginData: any = await api.post("/api/login", {
          email: form.email,
          password: form.password
        })

        if (loginData?.user) {
          setSession({ role: loginData.user.role, user: loginData.user })
          navigate("/")
        }
      }
    } catch (err: any) {
      setError(err?.error || "Erreur lors de l'inscription")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Prénom">
            <Input
              value={form.first_name}
              onChange={(e) => setForm(f => ({ ...f, first_name: e.target.value }))}
              className="h-11 apple-input-focus"
              placeholder="John"
              required
            />
          </Field>
          <Field label="Nom">
            <Input
              value={form.last_name}
              onChange={(e) => setForm(f => ({ ...f, last_name: e.target.value }))}
              className="h-11 apple-input-focus"
              placeholder="Doe"
              required
            />
          </Field>
        </div>

        <Field label="Email">
          <Input
            type="email"
            value={form.email}
            onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
            className="h-11 apple-input-focus"
            placeholder="john.doe@example.com"
            required
          />
        </Field>

        <Field label="Mot de passe">
          <Input
            type="password"
            value={form.password}
            onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
            className="h-11 apple-input-focus"
            placeholder="Minimum 8 caractères"
            minLength={8}
            required
          />
        </Field>

        <Field label="Niveau d'expérience">
          <Select
            value={form.experience_level}
            onValueChange={(value) => setForm(f => ({ ...f, experience_level: value }))}
          >
            <SelectTrigger className="h-11 apple-input-focus bg-white dark:bg-white text-black dark:text-black">
              <SelectValue placeholder="Sélectionnez votre niveau" />
            </SelectTrigger>
            <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
              <SelectItem value="junior">Junior</SelectItem>
              <SelectItem value="apprentice">Apprenti</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        <Field label="Présentation (optionnel)">
          <Textarea
            value={form.bio}
            onChange={(e) => setForm(f => ({ ...f, bio: e.target.value }))}
            className="min-h-[100px] apple-input-focus resize-none"
            placeholder="Parlez-nous de vous, vos objectifs, vos centres d'intérêt..."
          />
        </Field>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </motion.div>
      )}

      <div className="space-y-4">
        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 text-base font-medium bg-pink-600 hover:bg-pink-700 text-white dark:bg-pink-600 dark:hover:bg-pink-700 dark:text-white"
          size="lg"
        >
          {loading ? "Création du compte..." : "Créer mon compte développeur"}
        </Button>

        <div className="text-center">
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Déjà inscrit ?{" "}
            <span className="font-medium text-primary cursor-pointer">Se connecter</span>
          </button>
        </div>
      </div>
    </form>
  )
}

function RegisterCompany({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    description: "",
    website: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const setSession = useAuthStore((s) => s.setSession)
  const navigate = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // Inscription : retourne { id: X }
      const data: any = await api.post("/api/companies", form)

      if (data?.id) {
        // Connexion automatique après inscription, retourne { user }
        const loginData: any = await api.post("/api/login", {
          email: form.email,
          password: form.password
        })

        if (loginData?.user) {
          setSession({ role: loginData.user.role, user: loginData.user })
          navigate("/")
        }
      }
    } catch (err: any) {
      setError(err?.error || "Erreur lors de l'inscription")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="space-y-4">
        <Field label="Nom de l'entreprise">
          <Input
            value={form.name}
            onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
            className="h-11 apple-input-focus"
            placeholder="Acme Corp"
            required
          />
        </Field>

        <Field label="Email professionnel">
          <Input
            type="email"
            value={form.email}
            onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
            className="h-11 apple-input-focus"
            placeholder="contact@acme.com"
            required
          />
        </Field>

        <Field label="Mot de passe">
          <Input
            type="password"
            value={form.password}
            onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
            className="h-11 apple-input-focus"
            placeholder="Minimum 8 caractères"
            minLength={8}
            required
          />
        </Field>

        <Field label="Site web (optionnel)">
          <Input
            type="url"
            value={form.website}
            onChange={(e) => setForm(f => ({ ...f, website: e.target.value }))}
            className="h-11 apple-input-focus"
            placeholder="https://acme.com"
          />
        </Field>

        <Field label="Description (optionnel)">
          <Textarea
            value={form.description}
            onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
            className="min-h-[100px] apple-input-focus resize-none"
            placeholder="Présentez votre entreprise, votre domaine d'activité..."
          />
        </Field>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </motion.div>
      )}

      <div className="space-y-4">
        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 text-base font-medium bg-pink-600 hover:bg-pink-700 text-white dark:bg-pink-600 dark:hover:bg-pink-700 dark:text-white"
          size="lg"
        >
          {loading ? "Création du compte..." : "Créer mon compte entreprise"}
        </Button>

        <div className="text-center">
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Déjà inscrit ?{" "}
            <span className="font-medium text-primary cursor-pointer">Se connecter</span>
          </button>
        </div>
      </div>
    </form>
  )
}



import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Link } from "react-router-dom"
import { useAuthStore } from "@/store/auth"
import { Building2, Code2, Briefcase, TrendingUp, Users, Sparkles, ArrowRight } from "lucide-react"

export default function Home() {
  const session = useAuthStore((s) => s.session)

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <motion.section
        className="text-center space-y-6 py-12"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="inline-block">
          <motion.div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-blue-600/10 to-pink-600/10 border border-blue-600/20"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text text-transparent">
              Plateforme de matching développeurs-entreprises
            </span>
          </motion.div>
        </div>

        <motion.h1
          className="text-5xl md:text-6xl font-bold leading-tight"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          Trouvez le{" "}
          <span className="bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text text-transparent">
            projet parfait
          </span>
          <br />
          ou le{" "}
          <span className="bg-gradient-to-r from-pink-600 to-blue-600 bg-clip-text text-transparent">
            talent idéal
          </span>
        </motion.h1>

        <motion.p
          className="text-xl text-muted-foreground max-w-2xl mx-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          Geneva Skills connecte les développeurs juniors et apprentis avec des entreprises pour des projets innovants.
        </motion.p>

        <motion.div
          className="flex flex-wrap items-center justify-center gap-4 pt-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          {!session ? (
            <>
              <Button asChild size="lg" className="bg-gradient-to-r from-blue-600 to-pink-600 text-white hover:opacity-90">
                <Link to="/login?mode=signup" className="gap-2">
                  Commencer maintenant
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/projects">Explorer les projets</Link>
              </Button>
            </>
          ) : session.role === "developer" ? (
            <>
              <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-white">
                <Link to="/projects" className="gap-2">
                  Voir les projets
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/profile/developer">Mon profil</Link>
              </Button>
            </>
          ) : (
            <>
              <Button asChild size="lg" className="bg-pink-600 hover:bg-pink-700 text-white">
                <Link to="/profile/company" className="gap-2">
                  Créer un projet
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/developers">Voir les développeurs</Link>
              </Button>
            </>
          )}
        </motion.div>
      </motion.section>

      {/* Features Section */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-white apple-card-hover h-full">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-blue-600/10 flex items-center justify-center mb-4">
                <Code2 className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle>Pour les développeurs</CardTitle>
              <CardDescription>
                Trouvez des projets correspondant à vos compétences et développez votre expérience
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Recommandations personnalisées
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Postulez en un clic
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Messagerie intégrée
                </li>
              </ul>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-white apple-card-hover h-full">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-pink-600/10 flex items-center justify-center mb-4">
                <Building2 className="h-6 w-6 text-pink-600" />
              </div>
              <CardTitle>Pour les entreprises</CardTitle>
              <CardDescription>
                Publiez vos projets et trouvez les talents qui correspondent à vos besoins
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-pink-600" />
                  Gestion de projets
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-pink-600" />
                  Matching automatique
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-pink-600" />
                  Suivi des candidatures
                </li>
              </ul>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-white apple-card-hover h-full">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-green-600/10 flex items-center justify-center mb-4">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle>Système de matching</CardTitle>
              <CardDescription>
                Notre algorithme intelligent met en relation les profils compatibles
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-green-600" />
                  Score de compatibilité
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-green-600" />
                  Analyse des compétences
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-green-600" />
                  Recommandations en temps réel
                </li>
              </ul>
            </CardContent>
          </Card>
        </motion.div>
      </section>

      {/* Stats Section */}
      <motion.section
        className="rounded-2xl bg-gradient-to-r from-blue-600/10 to-pink-600/10 border border-blue-600/20 p-8"
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <div className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text text-transparent">
              100+
            </div>
            <div className="text-sm text-muted-foreground mt-1">Développeurs</div>
          </div>
          <div>
            <div className="text-3xl font-bold bg-gradient-to-r from-pink-600 to-blue-600 bg-clip-text text-transparent">
              50+
            </div>
            <div className="text-sm text-muted-foreground mt-1">Entreprises</div>
          </div>
          <div>
            <div className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
              200+
            </div>
            <div className="text-sm text-muted-foreground mt-1">Projets</div>
          </div>
          <div>
            <div className="text-3xl font-bold bg-gradient-to-r from-green-600 to-pink-600 bg-clip-text text-transparent">
              95%
            </div>
            <div className="text-sm text-muted-foreground mt-1">Satisfaction</div>
          </div>
        </div>
      </motion.section>

      {/* CTA Section */}
      <motion.section
        className="text-center space-y-6 py-12"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <h2 className="text-3xl md:text-4xl font-bold">
          Prêt à commencer votre aventure ?
        </h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Rejoignez Geneva Skills aujourd'hui et découvrez de nouvelles opportunités.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          {!session && (
            <>
              <Button asChild size="lg" className="bg-gradient-to-r from-blue-600 to-pink-600 text-white hover:opacity-90">
                <Link to="/login?mode=signup" className="gap-2">
                  <Users className="h-4 w-4" />
                  Créer un compte
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/projects" className="gap-2">
                  <Briefcase className="h-4 w-4" />
                  Parcourir les projets
                </Link>
              </Button>
            </>
          )}
        </div>
      </motion.section>
    </div>
  )
}

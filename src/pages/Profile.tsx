import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuthStore } from "@/store/auth"

// Redirecteur vers le bon profil selon le rôle
export default function Profile() {
  const session = useAuthStore((s) => s.session)
  const navigate = useNavigate()

  useEffect(() => {
    if (!session) {
      navigate("/login")
    } else if (session.role === "company") {
      navigate("/profile/company")
    } else {
      navigate("/profile/developer")
    }
  }, [session, navigate])

  return null
}


import { redirect } from "next/navigation";

// Compatibilidade: /login foi movido para /admin/login. Mantém o endereço
// antigo funcionando (sem 404) para quem tiver o link salvo.
export default function LoginRedirectPage() {
  redirect("/admin/login");
}

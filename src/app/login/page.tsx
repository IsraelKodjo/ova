import { redirect } from "next/navigation";
import { hasSupabase } from "@/server/config";
import LoginForm from "./form";
export default function Login() {
  if (!hasSupabase()) redirect("/");
  return (
    <main className="login">
      <div className="logo">
        ova<span>●</span>
      </div>
      <div className="eyebrow">PRIVATE STUDIO</div>
      <h1>Welcome back.</h1>
      <p className="muted">Sign in with the account provided by your host.</p>
      <LoginForm />
      <p className="small muted">
        Access is by invitation. Contact your host if you need a password reset.
      </p>
    </main>
  );
}

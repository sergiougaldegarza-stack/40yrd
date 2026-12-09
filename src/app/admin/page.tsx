import { redirect } from "next/navigation";

// El Dashboard se unificó con el TOP 25 (página de inicio).
export default function Dashboard() {
  redirect("/");
}

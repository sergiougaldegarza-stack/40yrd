import { requiereRol } from "@/lib/auth";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requiereRol("admin_general", "admin_combine");
  return <>{children}</>;
}

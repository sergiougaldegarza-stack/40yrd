import { Logo } from "@/components/Logo";
import { FormularioEntrar } from "./Formulario";

export const metadata = { title: "Iniciar sesión" };

export default function Entrar() {
  return (
    <div className="mx-auto max-w-sm">
      <div className="mb-6 text-center"><Logo grande /></div>
      <h1 className="titulo mb-4 text-center text-xl">Iniciar sesión</h1>
      <FormularioEntrar />
    </div>
  );
}

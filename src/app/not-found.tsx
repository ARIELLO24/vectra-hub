import Link from "next/link";
import { StateMessage } from "@/components/ui/state-message";

export default function NotFound() {
  return (
    <div className="container-page py-14">
      <StateMessage
        title="Página não encontrada"
        action={
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
            Ir para o início
          </Link>
        }
      >
        O endereço pode ter mudado ou nunca ter existido.
      </StateMessage>
    </div>
  );
}

import Link from "next/link";
import { StateMessage } from "@/components/ui/state-message";

export default function PlayerNotFound() {
  return (
    <div className="container-page py-14">
      <StateMessage
        title="Jogador não encontrado"
        action={
          <Link href="/leaderboard" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
            Voltar ao ranking
          </Link>
        }
      >
        Esse jogador não existe ou ainda não terminou nenhuma partida no VECTRA.
      </StateMessage>
    </div>
  );
}

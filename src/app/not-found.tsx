import Link from "next/link";
import { KnockedOut } from "@/components/KnockedOut";

export default function NotFound() {
  return (
    <KnockedOut code="404" winner="👑" title="Bu sayfa ilk turda elendi">
      <p className="muted">Aradığın şey silinmiş ya da hiç var olmamış olabilir.</p>
      <div className="acts">
        <Link className="btn pri" href="/">
          Ana sayfaya dön
        </Link>
        <Link className="btn" href="/rastgele" prefetch={false}>
          Rastgele turnuva oyna
        </Link>
      </div>
    </KnockedOut>
  );
}

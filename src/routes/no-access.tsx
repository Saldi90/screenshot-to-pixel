import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/no-access")({
  head: () => ({
    meta: [
      { title: "Akses ditolak — Gesit Digital Studio" },
      { name: "description", content: "Hanya Owner yang dapat mengakses pusat kendali." },
      { property: "og:title", content: "Akses ditolak — Gesit Digital Studio" },
      { property: "og:description", content: "Hanya Owner yang dapat mengakses pusat kendali." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NoAccess,
});

function NoAccess() {
  const navigate = useNavigate();
  return (
    <div className="dark grid min-h-screen place-items-center bg-background px-4 text-center text-foreground">
      <div className="max-w-md">
        <h1 className="text-xl font-bold">Akses ditolak</h1>
        <p className="mt-2 text-sm text-muted-foreground">Akun ini bukan Owner Gesit Digital Studio. Hanya Owner yang dapat membuka pusat kendali perusahaan.</p>
        <Button
          className="mt-6"
          variant="outline"
          onClick={async () => {
            await supabase.auth.signOut();
            await navigate({ to: "/auth", replace: true });
          }}
        >
          Keluar
        </Button>
      </div>
    </div>
  );
}

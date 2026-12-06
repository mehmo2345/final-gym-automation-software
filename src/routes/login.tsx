import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Brand } from "@/components/gym/ui";
import { MemberLoginCard } from "@/components/gym/member-login";
import { useMembers, useMemberSession } from "@/lib/gym-store";

const TITLE = "Member sign in — Fit Pro Gym";
const DESCRIPTION = "Sign in with your mobile number and Gym ID to view your membership.";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const members = useMembers();
  const session = useMemberSession();

  // Already logged in: go straight to the member's own page.
  useEffect(() => {
    if (session) void navigate({ to: "/member/$code", params: { code: session }, replace: true });
  }, [session, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-header">
        <div className="mx-auto max-w-6xl px-4 py-3.5">
          <Brand />
        </div>
      </header>
      <main className="px-4 py-12">
        {members && session === null ? (
          <MemberLoginCard
            members={members}
            onSuccess={(m) => void navigate({ to: "/member/$code", params: { code: m.code } })}
          />
        ) : null}
        <p className="mt-6 text-center text-sm text-muted-foreground">
          New to Fit Pro Gym?{" "}
          <Link to="/" className="font-semibold text-primary hover:underline">
            Create a membership
          </Link>
        </p>
      </main>
    </div>
  );
}

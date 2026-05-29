import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowLeft, LogOut } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { BrandMark } from "@/components/layout/brand-mark";
import { PageShell } from "@/components/layout/page-shell";
import { SectionHeading } from "@/components/layout/section-heading";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  getTelegramAdminConfig,
  isAdminOpenAccessEnabled,
  logAdminAuthError,
} from "@/features/admin/server/config";
import {
  ADMIN_DENIED_COOKIE,
  ADMIN_SESSION_COOKIE,
  readAdminDeniedCookieValue,
  readAdminSessionCookieValue,
  type AdminDeniedLogin,
} from "@/features/admin/server/session";
import { AdminMusicSettings } from "@/features/music/components/admin-music-settings";
import { messages } from "@/shared/messages";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const openAccess = isAdminOpenAccessEnabled();
  const state = await getAdminPageState();

  if (state.kind === "settings") {
    return <AdminSettings showLogout={!openAccess} />;
  }

  if (state.kind === "denied") {
    return <AdminDenied denied={state.denied} />;
  }

  redirect("/");
}

type AdminPageState =
  | { kind: "settings" }
  | { kind: "denied"; denied: AdminDeniedLogin }
  | { kind: "redirect" };

async function getAdminPageState(): Promise<AdminPageState> {
  if (isAdminOpenAccessEnabled()) {
    return { kind: "settings" };
  }

  const cookieStore = await cookies();

  try {
    const config = getTelegramAdminConfig();
    const session = readAdminSessionCookieValue(
      cookieStore.get(ADMIN_SESSION_COOKIE)?.value,
      config.sessionSecret,
    );

    if (session) {
      return { kind: "settings" };
    }

    const denied = readAdminDeniedCookieValue(
      cookieStore.get(ADMIN_DENIED_COOKIE)?.value,
      config.sessionSecret,
    );

    if (denied) {
      return { kind: "denied", denied };
    }
  } catch (error) {
    logAdminAuthError("admin page", error);
  }

  return { kind: "redirect" };
}

function AdminShell({
  children,
  showLogout,
}: {
  children: React.ReactNode;
  showLogout?: boolean;
}) {
  return (
    <main className="min-h-svh bg-background">
      <AppHeader
        size="default"
        actions={
          <>
            <Button asChild variant="ghost" size="sm" className="rounded-full">
              <Link href="/">
                <ArrowLeft className="size-4" />
                <span className="hidden sm:inline">{messages.common.back}</span>
              </Link>
            </Button>
            {showLogout ? (
              <form action="/auth/logout" method="post">
                <Button type="submit" variant="ghost" size="sm" className="rounded-full">
                  <LogOut className="size-4" />
                  <span className="hidden sm:inline">
                    {messages.common.logout}
                  </span>
                </Button>
              </form>
            ) : null}
            <ThemeToggle />
          </>
        }
      >
        <BrandMark size="sm" />
      </AppHeader>

      <PageShell size="default" className="py-10 sm:py-14">
        {children}
      </PageShell>
    </main>
  );
}

function AdminSettings({ showLogout }: { showLogout: boolean }) {
  return (
    <AdminShell showLogout={showLogout}>
      <SectionHeading
        eyebrow={messages.admin.eyebrow}
        title={messages.admin.settingsTitle}
        description={messages.admin.settingsDescription}
        size="lg"
      />
      <div className="mt-10 rounded-3xl border border-border/60 bg-card/85 p-6 shadow-soft backdrop-blur sm:p-8">
        <AdminMusicSettings />
      </div>
    </AdminShell>
  );
}

function AdminDenied({ denied }: { denied: AdminDeniedLogin }) {
  return (
    <AdminShell>
      <SectionHeading
        eyebrow={messages.admin.eyebrow}
        title={messages.admin.deniedTitle}
        description={messages.admin.deniedDescription}
        size="lg"
      />
      <div className="mt-10 rounded-3xl border border-border/60 bg-card/85 p-6 shadow-soft backdrop-blur sm:p-8">
        <p className="text-sm text-muted-foreground">
          {messages.admin.telegramIdLabel}{" "}
          <span className="font-mono text-foreground">{denied.telegramId}</span>
        </p>
      </div>
    </AdminShell>
  );
}

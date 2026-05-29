import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowLeft, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getTelegramAdminConfig,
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

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const state = await getAdminPageState();

  if (state.kind === "settings") {
    return <AdminSettings />;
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

function AdminSettings() {
  return (
    <main className="min-h-svh bg-background px-6 py-8">
      <section className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-3xl items-center">
        <Card className="w-full bg-card/95">
          <CardHeader>
            <CardTitle className="text-2xl tracking-normal">
              Настройки админа
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <AdminMusicSettings />
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href="/">
                  <ArrowLeft className="size-4" />
                  Назад
                </Link>
              </Button>
              <form action="/auth/logout" method="post">
                <Button type="submit" variant="secondary">
                  <LogOut className="size-4" />
                  Выйти
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

function AdminDenied({ denied }: { denied: AdminDeniedLogin }) {
  return (
    <main className="min-h-svh bg-background px-6 py-8">
      <section className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-2xl items-center">
        <Card className="w-full bg-card/95">
          <CardHeader>
            <CardTitle className="text-2xl tracking-normal">
              Настройки админа
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-foreground">
                Доступ к разделу администратора вам недоступен.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Ваш Telegram ID: {denied.telegramId}
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/">
                <ArrowLeft className="size-4" />
                Назад
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

import { isAdminOpenAccessEnabled } from "@/features/admin/server/config";
import { LandingPage } from "@/features/board/components/landing-page";

type HomePageProps = {
  searchParams: Promise<{
    adminLoginError?: string;
  }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const { adminLoginError } = await searchParams;
  const adminOpenAccess = isAdminOpenAccessEnabled();

  return (
    <LandingPage
      adminOpenAccess={adminOpenAccess}
      adminLoginError={
        !adminOpenAccess && adminLoginError === "telegram"
      }
    />
  );
}

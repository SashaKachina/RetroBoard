import { LandingPage } from "@/features/board/components/landing-page";

type HomePageProps = {
  searchParams: Promise<{
    adminLoginError?: string;
  }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const { adminLoginError } = await searchParams;

  return <LandingPage adminLoginError={adminLoginError === "telegram"} />;
}

import { FeedbackPage } from "@/features/feedback/components/feedback-page";

type PageProps = {
  params: Promise<{
    boardId: string;
  }>;
};

export default async function FeedbackRoute({ params }: PageProps) {
  const { boardId } = await params;

  return <FeedbackPage boardId={boardId} />;
}

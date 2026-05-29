import type { Metadata } from "next";
import { NotFoundPage } from "@/components/layout/not-found-page";
import { messages } from "@/shared/messages";

export const metadata: Metadata = {
  title: messages.notFound.metadataTitle,
  description: messages.notFound.description,
};

export default function NotFound() {
  return <NotFoundPage />;
}

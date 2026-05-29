import { Card, CardContent } from "@/components/ui/card";

export function EmptyCardList() {
  return (
    <Card className="border-dashed bg-background/60 shadow-none">
      <CardContent className="flex min-h-32 items-center justify-center p-4 text-center text-sm text-muted-foreground">
        Пока нет карточек
      </CardContent>
    </Card>
  );
}

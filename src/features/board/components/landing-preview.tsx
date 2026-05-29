import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { COLUMN_META, type BoardColumn } from "@/features/board/model/types";

const previewCards: Record<BoardColumn, string[]> = {
  good: ["Регрессы стали стабильнее", "Быстро нашли критичные дефекты"],
  bad: ["Много ручной рутины", "Не хватало прозрачности по рискам"],
  improvement: ["Обновить чек-листы", "Выделить время на автотесты"],
};

export function LandingPreview() {
  return (
    <Card className="bg-background/75 shadow-2xl shadow-primary/10 backdrop-blur">
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 border-b p-4">
        <div>
          <CardTitle>Preview: QA Retro</CardTitle>
          <CardDescription className="mt-1">
            Три фокуса обсуждения
          </CardDescription>
        </div>
        <Badge variant="success">Active</Badge>
      </CardHeader>
      <CardContent className="grid gap-3 p-4 md:grid-cols-3">
        {(["good", "bad", "improvement"] as const).map((column) => (
          <Card key={column}>
            <CardHeader className="p-3 pb-0">
              <CardTitle className="text-sm">
                {COLUMN_META[column].title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-3 pt-3">
              {previewCards[column].map((card) => (
                <Card key={card} className="bg-background shadow-sm">
                  <CardContent className="p-3 text-sm">{card}</CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        ))}
      </CardContent>
    </Card>
  );
}

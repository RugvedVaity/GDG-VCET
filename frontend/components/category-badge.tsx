import { Badge } from "@/components/ui/badge";
import type { Category } from "@/types/workspace";

export function CategoryBadge({
  categoryId,
  categories,
}: {
  categoryId?: string | null;
  categories: Category[];
}) {
  if (!categoryId) return null;
  const cat = categories.find((item) => item.id === categoryId);
  if (!cat) return null;

  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span
        className="size-2 rounded-full shrink-0"
        style={{ backgroundColor: cat.color || "#4f46e5" }}
      />
      {cat.name}
    </Badge>
  );
}

import { useDrag } from "react-dnd";
import { ComponentType } from "@/store/useBuilderStore";
import { cn } from "@/lib/utils";
import {
  Type,
  Table,
  List,
  LayoutGrid,
  BarChart,
  QrCode,
  Image,
  PenTool,
} from "lucide-react";

interface DraggableItemProps {
  type: ComponentType;
  label: string;
}

const icons = {
  texto: Type,
  tabela: Table,
  lista: List,
  info_grid: LayoutGrid,
  grafico: BarChart,
  qrcode: QrCode,
  foto: Image,
  assinaturas: PenTool,
};

export function DraggableItem({ type, label }: DraggableItemProps) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: "COMPONENT",
    item: { type },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }));

  const Icon = (icons as any)[type] || PenTool;

  return (
    <div
      ref={drag}
      className={cn(
        "flex items-center gap-3 p-3 mb-2 bg-white border rounded-md cursor-grab hover:border-primary hover:bg-accent transition-all shadow-sm",
        isDragging && "opacity-50"
      )}
    >
      <Icon className="w-4 h-4 text-muted-foreground" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

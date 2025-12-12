import { useDrop } from "react-dnd";
import { useBuilderStore } from "@/store/useBuilderStore";
import { RenderedComponent } from "./RenderedComponent";
import { cn } from "@/lib/utils";

export function DropZone() {
  const { components, addComponent } = useBuilderStore();

  const [{ isOver }, drop] = useDrop(() => ({
    accept: "COMPONENT",
    drop: (item: { type: any }) => addComponent(item.type),
    collect: (monitor) => ({
      isOver: !!monitor.isOver(),
    }),
  }));

  return (
    <div
      ref={drop}
      className={cn(
        "min-h-[800px] w-[210mm] mx-auto bg-white shadow-lg p-[20mm] transition-colors",
        isOver ? "bg-blue-50 ring-2 ring-blue-400 ring-inset" : ""
      )}
    >
      {components.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-gray-200 rounded-lg p-10">
          <p>Arraste componentes do menu lateral para começar</p>
        </div>
      ) : (
        components.map((component, index) => (
          <RenderedComponent
            key={component.id}
            component={component}
            index={index}
          />
        ))
      )}
    </div>
  );
}

import { useRef } from "react";
import { useDrag, useDrop } from "react-dnd";
import { useBuilderStore, ComponentData } from "@/store/useBuilderStore";
import { cn } from "@/lib/utils";
import { Trash2, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RenderedComponentProps {
  component: ComponentData;
  index: number;
}

export function RenderedComponent({
  component,
  index,
}: RenderedComponentProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { selectComponent, selectedId, removeComponent, moveComponent } =
    useBuilderStore();
  const isSelected = selectedId === component.id;

  const [{ handlerId }, drop] = useDrop({
    accept: "SORTABLE_COMPONENT",
    collect(monitor) {
      return {
        handlerId: monitor.getHandlerId(),
      };
    },
    hover(item: any, monitor) {
      if (!ref.current) return;
      const dragIndex = item.index;
      const hoverIndex = index;

      if (dragIndex === hoverIndex) return;

      const hoverBoundingRect = ref.current?.getBoundingClientRect();
      const hoverMiddleY =
        (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;
      const clientOffset = monitor.getClientOffset();
      const hoverClientY = (clientOffset as any).y - hoverBoundingRect.top;

      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) return;
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) return;

      moveComponent(dragIndex, hoverIndex);
      item.index = hoverIndex;
    },
  });

  const [{ isDragging }, drag] = useDrag({
    type: "SORTABLE_COMPONENT",
    item: () => ({ id: component.id, index }),
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  drag(drop(ref));

  const renderPreview = () => {
    switch (component.componente) {
      case "texto":
        return (
          <div
            style={{
              textAlign: component.alinhamento as any,
              overflowWrap: "anywhere",
            }}
            className="break-words"
          >
            {component.titulo && (
              <h3 className="font-bold mb-2">{component.titulo}</h3>
            )}
            <div
              dangerouslySetInnerHTML={{ __html: component.conteudo }}
              className="break-words"
              style={{
                fontSize: component.tamanhoFonte,
                color: component.cor,
                overflowWrap: "anywhere",
              }}
            />
          </div>
        );
      case "qrcode":
        return (
          <div
            className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded break-words"
            style={{ overflowWrap: "anywhere" }}
          >
            <p className="font-bold mb-2 break-words">{component.titulo}</p>
            <div className="w-32 h-32 bg-gray-200 flex items-center justify-center text-xs text-gray-500">
              QR Code Preview
            </div>
            <p className="text-xs text-gray-500 mt-2 break-words">
              {component.legenda}
            </p>
          </div>
        );
      case "grafico":
        return (
          <div
            className="p-4 bg-gray-50 rounded text-center break-words"
            style={{ overflowWrap: "anywhere" }}
          >
            <h4 className="font-bold break-words">{component.titulo}</h4>
            <div className="h-40 bg-gray-200 mt-2 flex items-center justify-center text-gray-500">
              Gráfico (Chart.js)
            </div>
            <p className="text-xs text-gray-500 mt-1 break-words">
              {component.descricao}
            </p>
          </div>
        );
      case "lista":
        return (
          <div className="break-words" style={{ overflowWrap: "anywhere" }}>
            {component.titulo && (
              <h4 className="font-bold mb-2 break-words">{component.titulo}</h4>
            )}
            {component.ordenada ? (
              <ol className="list-decimal pl-5 break-words">
                {component.itens?.map((it: string, i: number) => (
                  <li
                    key={i}
                    className="break-words"
                    style={{ overflowWrap: "anywhere" }}
                  >
                    {it}
                  </li>
                ))}
              </ol>
            ) : (
              <ul className="list-disc pl-5 break-words">
                {component.itens?.map((it: string, i: number) => (
                  <li
                    key={i}
                    className="break-words"
                    style={{ overflowWrap: "anywhere" }}
                  >
                    {it}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      case "tabela":
        return (
          <div className="overflow-x-auto">
            {component.titulo && (
              <h4 className="font-bold mb-2">{component.titulo}</h4>
            )}
            <table className="w-full text-sm border-collapse border table-fixed">
              <thead className="bg-gray-100">
                <tr>
                  {component.colunas?.map((col: string, i: number) => (
                    <th
                      key={i}
                      className="border p-2 text-left break-words"
                      style={{ overflowWrap: "anywhere" }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {component.linhas?.map((row: string[], i: number) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td
                        key={j}
                        className="border p-2 break-words align-top"
                        style={{ overflowWrap: "anywhere" }}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case "info_grid":
        return (
          <div
            className="bg-gray-50 p-3 rounded border break-words"
            style={{ overflowWrap: "anywhere" }}
          >
            <h4 className="font-bold border-b pb-1 mb-2 text-blue-800">
              {component.tituloSecao}
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {component.itens?.map((item: any, i: number) => (
                <div
                  key={i}
                  className="text-sm break-words"
                  style={{ overflowWrap: "anywhere" }}
                >
                  <span className="font-bold text-gray-600">{item.label}:</span>{" "}
                  {item.valor}
                </div>
              ))}
            </div>
          </div>
        );
      case "assinaturas":
        return (
          <div className="flex justify-around mt-4 flex-wrap gap-4">
            {component.assinantes?.map((ass: any, i: number) => (
              <div
                key={i}
                className="text-center min-w-[150px] break-words"
                style={{ overflowWrap: "anywhere" }}
              >
                <div className="border-t border-black pt-2 font-bold break-words">
                  {ass.nome}
                </div>
                <div className="text-xs break-words">{ass.cargo}</div>
                {ass.documento ? (
                  <div className="text-[11px] text-gray-600 break-words">
                    CPF/CNPJ: {ass.documento}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        );
      case "foto":
        return (
          <div
            style={{
              textAlign: component.alinhamento as any,
              overflowWrap: "anywhere",
            }}
            className="break-words"
          >
            {component.titulo && (
              <h3 className="font-bold mb-2">{component.titulo}</h3>
            )}
            <div className="w-full">
              {component.conteudo ? (
                <img
                  src={component.conteudo}
                  alt={component.titulo || "imagem"}
                  style={{
                    maxWidth: component.largura || "100%",
                    height: "auto",
                    display: "inline-block",
                  }}
                />
              ) : (
                <div className="bg-gray-100 h-40 w-full flex items-center justify-center text-gray-400">
                  Sem imagem
                </div>
              )}
            </div>
            {component.legenda && (
              <div
                className="text-xs text-gray-500 mt-2 break-words"
                style={{ overflowWrap: "anywhere" }}
              >
                {component.legenda}
              </div>
            )}
          </div>
        );
      default:
        return <div className="text-red-500">Componente desconhecido</div>;
    }
  };

  return (
    <div
      ref={ref}
      data-handler-id={handlerId}
      onClick={() => selectComponent(component.id)}
      className={cn(
        "relative group mb-4 p-4 border-2 rounded-lg transition-all cursor-pointer bg-white",
        isSelected
          ? "border-primary ring-2 ring-primary/20"
          : "border-transparent hover:border-gray-300",
        isDragging && "opacity-0"
      )}
    >
      <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
        <div className="cursor-move p-1 hover:bg-gray-100 rounded text-gray-400">
          <GripVertical size={16} />
        </div>
        <Button
          variant="destructive"
          size="icon"
          className="h-6 w-6"
          onClick={(e) => {
            e.stopPropagation();
            removeComponent(component.id);
          }}
        >
          <Trash2 size={12} />
        </Button>
      </div>

      {renderPreview()}
    </div>
  );
}

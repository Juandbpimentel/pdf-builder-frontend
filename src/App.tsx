/// <reference types="vite/client" />
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { DraggableItem } from "@/components/Builder/DraggableItem";
import { DropZone } from "@/components/Builder/DropZone";
import { PropertiesPanel } from "@/components/Properties/PropertiesPanel";
import { useBuilderStore } from "@/store/useBuilderStore";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { FileDown, Code } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import axios from "axios";

function App() {
  const { components, templateType } = useBuilderStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [fileName, setFileName] = useState(() =>
    templateType ? `${templateType}` : "documento"
  );

  // Resizable properties sidebar state
  const defaultWidth = 320;
  const minWidth = 220;
  const [propertiesWidth, setPropertiesWidth] = useState(() => {
    try {
      const stored = localStorage.getItem("propertiesWidth");
      return stored ? Number(stored) : defaultWidth;
    } catch (e) {
      return defaultWidth;
    }
  });
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(propertiesWidth);

  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      if (!draggingRef.current) return;
      const delta = e.clientX - startXRef.current;
      let newWidth = Math.round(startWidthRef.current - delta);
      newWidth = Math.max(
        minWidth,
        Math.min(newWidth, window.innerWidth - 200)
      );
      setPropertiesWidth(newWidth);
    }

    function onMouseUp() {
      if (draggingRef.current) {
        draggingRef.current = false;
        localStorage.setItem("propertiesWidth", String(propertiesWidth));
      }
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [propertiesWidth]);

  const onHandleDown = (clientX: number) => {
    draggingRef.current = true;
    startXRef.current = clientX;
    startWidthRef.current = propertiesWidth;
  };

  const onHandleMouseDown = (e: React.MouseEvent) => {
    onHandleDown(e.clientX);
  };
  const onHandleTouchStart = (e: React.TouchEvent) => {
    onHandleDown(e.touches[0].clientX);
  };

  const handleGeneratePDF = async () => {
    setIsGenerating(true);
    try {
      const payload = {
        templateName: "builder",
        data: {
          secoes: components.map(({ id, ...rest }) => rest),
        },
        fileName: fileName || undefined,
      };

      const apiUrl =
        import.meta.env.VITE_PUBLIC_API_URL || "http://localhost:3000";
      const response = await axios.post(`${apiUrl}/generate-pdf`, payload, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const disposition = response.headers?.["content-disposition"];
      let downloadName = `${fileName || "documento"}-${Date.now()}.pdf`;

      if (disposition) {
        const match = disposition.match(
          /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/
        );
        if (match != null && match[1]) {
          downloadName = match[1].replace(/['"]+/g, "");
        }
      }

      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", downloadName);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Erro ao gerar PDF", error);
      alert("Erro ao gerar PDF. Verifique o console.");
    } finally {
      setIsGenerating(false);
    }
  };

  const getJsonPayload = () => {
    return JSON.stringify(
      {
        templateName: "builder",
        data: {
          secoes: components.map(({ id, ...rest }) => rest),
        },
        fileName: fileName || undefined,
      },
      null,
      2
    );
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex h-screen bg-gray-100 overflow-hidden font-sans">
        {/* Sidebar Esquerda - Componentes */}
        <div className="w-64 bg-white border-r flex flex-col">
          <div className="p-4 border-b">
            <h1 className="font-bold text-xl text-primary">PDF Builder</h1>
            <p className="text-xs text-muted-foreground">
              Arraste os componentes
            </p>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
                Básicos
              </p>
              <DraggableItem type="texto" label="Texto / HTML" />
              <DraggableItem type="lista" label="Lista" />
              <DraggableItem type="tabela" label="Tabela" />
            </div>
            <div className="space-y-1 mt-6">
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
                Avançados
              </p>
              <DraggableItem type="info_grid" label="Grid de Info" />
              <DraggableItem type="grafico" label="Gráfico" />
              <DraggableItem type="qrcode" label="QR Code" />
              <DraggableItem type="foto" label="Imagem" />
              <DraggableItem type="assinaturas" label="Assinaturas" />
            </div>
          </div>
          <div className="p-4 border-t bg-gray-50">
            <div className="text-xs text-center text-gray-400">v1.0.0</div>
          </div>
        </div>

        {/* Área Central - Builder */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 bg-white border-b flex items-center justify-between px-6 shadow-sm z-10">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-600">Modo:</span>
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold">
                Builder
              </span>
            </div>
            <div className="flex gap-2 items-center">
              <div className="flex items-center gap-2">
                <Label className="sr-only">Nome do arquivo</Label>
                <Input
                  className="w-44 text-sm"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  placeholder="nome-do-arquivo"
                />
              </div>
              <Dialog open={jsonOpen} onOpenChange={setJsonOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Code className="w-4 h-4 mr-2" />
                    JSON
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>JSON Payload</DialogTitle>
                    <DialogDescription>
                      Copie o JSON abaixo (contendo fileName) para usar na API.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <Textarea
                      className="font-mono text-xs h-[400px]"
                      readOnly
                      value={getJsonPayload()}
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(getJsonPayload());
                          // Minimal feedback; we could use a toast later
                          alert("JSON copiado para a área de transferência.");
                        } catch (err) {
                          console.error("Erro ao copiar JSON", err);
                          alert("Erro ao copiar JSON. Use Ctrl+C ou Cmd+C.");
                        }
                      }}
                    >
                      Copiar JSON
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Button
                size="sm"
                onClick={handleGeneratePDF}
                disabled={isGenerating}
              >
                <FileDown className="w-4 h-4 mr-2" />
                {isGenerating ? "Gerando..." : "Gerar PDF"}
              </Button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-8 bg-gray-100/50">
            <DropZone />
          </main>
        </div>

        {/* Handle redimensionável */}
        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={onHandleMouseDown}
          onTouchStart={onHandleTouchStart}
          className="w-[8px] cursor-col-resize hover:bg-gray-200 transition-colors bg-transparent"
          style={{ zIndex: 30 }}
        />

        {/* Sidebar Direita - Propriedades */}
        <div
          className="bg-white border-l flex flex-col shadow-xl z-20"
          style={{ width: propertiesWidth, minWidth: minWidth }}
        >
          <div className="p-4 border-b bg-gray-50">
            <h2 className="font-semibold text-sm">Propriedades</h2>
          </div>
          <PropertiesPanel />
        </div>
      </div>
    </DndProvider>
  );
}

export default App;

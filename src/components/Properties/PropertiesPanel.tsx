import { useEffect, useMemo, useRef } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useBuilderStore } from "@/store/useBuilderStore";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, Plus } from "lucide-react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
// Schemas de validação básicos
const baseSchema = z.object({
  titulo: z.string().optional(),
});

export function PropertiesPanel() {
  const { components, selectedId, updateComponent } = useBuilderStore();
  const selectedComponent = components.find((c) => c.id === selectedId);

  if (!selectedComponent) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Selecione um componente para editar suas propriedades.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg capitalize">
            {selectedComponent.componente}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DynamicForm
            key={selectedComponent.id}
            component={selectedComponent}
            onUpdate={(data) => updateComponent(selectedComponent.id, data)}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function DynamicForm({
  component,
  onUpdate,
}: {
  component: any;
  onUpdate: (data: any) => void;
}) {
  const { register, control, watch } = useForm({
    defaultValues: component,
    resolver: zodResolver(baseSchema),
  });

  const quillRef = useRef<any>(null);
  const onUpdateRef = useRef(onUpdate);
  const componentRef = useRef(component);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    componentRef.current = component;
  }, [component]);

  const normalizeValueForComponent = (value: any) => {
    const current = componentRef.current;
    if (!current || !value) return value;

    // Evita clobber de campos internos quando algum input não está registrado
    // (ex.: documento dentro de assinantes) preservando valores existentes.
    if (current.componente === "assinaturas") {
      const existing = Array.isArray(current.assinantes)
        ? current.assinantes
        : [];
      const incoming = Array.isArray(value.assinantes) ? value.assinantes : [];
      return {
        ...value,
        assinantes: incoming.map((ass: any, i: number) => ({
          ...(existing[i] ?? {}),
          ...(ass ?? {}),
          documento:
            (ass && ass.documento !== undefined
              ? ass.documento
              : existing[i]?.documento) ?? "",
        })),
      };
    }

    if (current.componente === "info_grid") {
      const existing = Array.isArray(current.itens) ? current.itens : [];
      const incoming = Array.isArray(value.itens) ? value.itens : [];
      return {
        ...value,
        itens: incoming.map((it: any, i: number) => ({
          ...(existing[i] ?? {}),
          ...(it ?? {}),
          label:
            (it && it.label !== undefined ? it.label : existing[i]?.label) ??
            "",
          valor:
            (it && it.valor !== undefined ? it.valor : existing[i]?.valor) ??
            "",
        })),
      };
    }

    return value;
  };
  const quillFieldContextRef = useRef<{
    fieldOnChange?: (value: any) => void;
    component?: any;
    onUpdate?: (data: any) => void;
  }>({});

  const quillModules = useMemo(() => {
    return {
      toolbar: {
        container: [
          [{ header: [1, 2, false] }],
          ["bold", "italic", "underline", "strike"],
          [{ list: "ordered" }, { list: "bullet" }],
          ["link", "image"],
          ["clean"],
        ],
        handlers: {
          image: function () {
            const toolbarModule = this as any;
            const quill =
              toolbarModule?.quill ||
              (quillRef.current ? quillRef.current.getEditor() : null);

            if (!quill) return;

            const input = document.createElement("input");
            input.setAttribute("type", "file");
            input.setAttribute("accept", "image/*");
            input.click();

            input.onchange = async () => {
              const file = input.files && input.files[0];
              if (!file) return;

              const apiUrl =
                import.meta.env.VITE_PUBLIC_API_URL || "http://localhost:3000";

              let url: string | undefined;
              try {
                const formData = new FormData();
                formData.append("image", file);
                const uploadResp = await fetch(`${apiUrl}/upload-image`, {
                  method: "POST",
                  body: formData,
                });
                if (uploadResp.ok) {
                  const json = await uploadResp.json();
                  url = json.url;
                }
              } catch (err) {
                // fallback to base64
              }

              const insertImage = (imageUrl: string) => {
                const sel = quill.getSelection(true) || {
                  index: quill.getLength(),
                };
                const range = sel.index;
                quill.insertEmbed(range, "image", imageUrl);
                try {
                  quill.setSelection(range + 1);
                } catch (e) {
                  // Em alguns casos o editor ainda não tem o range no DOM
                }

                const html = quill.root.innerHTML;
                const ctx = quillFieldContextRef.current;
                ctx.fieldOnChange?.(html);

                // Atualiza a store imediatamente para imagens inseridas via toolbar
                if (ctx.onUpdate) {
                  ctx.onUpdate({ conteudo: html });
                }
              };

              if (url) {
                insertImage(url);
                return;
              }

              const reader = new FileReader();
              reader.onload = () => {
                const dataUrl = reader.result as string;
                insertImage(dataUrl);
              };
              reader.readAsDataURL(file);
            };
          },
        },
      },
    };
  }, []);

  // Auto-save on change
  useEffect(() => {
    const prevSnapshotRef: { current: string | undefined } = {
      current: undefined,
    };

    const safeStringify = (obj: any) => {
      try {
        return JSON.stringify(obj);
      } catch {
        // Em último caso, sempre considera "diferente"
        return String(Date.now());
      }
    };

    const subscription = watch((value) => {
      const normalized = normalizeValueForComponent(value);
      const nextSnapshot = safeStringify(normalized);

      // Primeira chamada do watch: apenas inicializa snapshot
      if (prevSnapshotRef.current === undefined) {
        prevSnapshotRef.current = nextSnapshot;
        return;
      }

      if (prevSnapshotRef.current !== nextSnapshot) {
        prevSnapshotRef.current = nextSnapshot;
        onUpdateRef.current(normalized);
      }
    });
    return () => subscription.unsubscribe();
  }, [watch]);

  const renderFields = () => {
    const currentModo =
      watch("modoEditor") || component.modoEditor || "wysiwyg";
    switch (component.componente) {
      case "texto":
        return (
          <>
            <div className="space-y-2 mb-4">
              <Label>Título</Label>
              <Input {...register("titulo")} />
            </div>
            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between">
                <Label>Conteúdo (HTML)</Label>
                <div className="flex items-center gap-2">
                  <Label className="text-xs">Modo</Label>
                  <select
                    {...register("modoEditor")}
                    className="text-xs p-1 border rounded"
                  >
                    <option value="wysiwyg">Editor</option>
                    <option value="html">HTML</option>
                  </select>
                </div>
              </div>

              <div className="min-h-[240px] border rounded p-1 bg-white">
                <Controller
                  name="conteudo"
                  control={control as any}
                  defaultValue={component.conteudo ?? ""}
                  render={({ field }) => {
                    // Mantém referências atuais sem recriar modules/handlers a cada render
                    quillFieldContextRef.current = {
                      fieldOnChange: field.onChange,
                      component,
                      onUpdate,
                    };

                    // escolha do editor com base na propriedade 'modoEditor' observada (watch)
                    const modo = currentModo;
                    if (modo === "html") {
                      return (
                        <textarea
                          value={field.value ?? component.conteudo ?? ""}
                          onChange={(e) => field.onChange(e.target.value)}
                          className="w-full min-h-[180px] p-2 border rounded bg-white text-sm font-mono"
                        />
                      );
                    }

                    return (
                      <ReactQuill
                        ref={quillRef}
                        key={`quill-${component.id}-${modo}`}
                        theme="snow"
                        value={field.value ?? component.conteudo ?? ""}
                        onChange={(val: string) => {
                          field.onChange(val);
                        }}
                        modules={quillModules}
                        formats={[
                          "header",
                          "bold",
                          "italic",
                          "underline",
                          "strike",
                          "list",
                          "bullet",
                          "link",
                          "image",
                        ]}
                      />
                    );
                  }}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="space-y-2">
                <Label>Alinhamento</Label>
                <select
                  {...register("alinhamento")}
                  className="w-full p-2 border rounded text-sm"
                >
                  <option value="left">Esquerda</option>
                  <option value="center">Centro</option>
                  <option value="right">Direita</option>
                  <option value="justify">Justificado</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Tamanho Fonte (px)</Label>
                <Input type="number" {...register("tamanhoFonte")} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Cor</Label>
              <Input
                type="color"
                {...register("cor")}
                className="h-10 w-full"
              />
            </div>
          </>
        );

      case "qrcode":
        return (
          <>
            <div className="space-y-2 mb-4">
              <Label>Título</Label>
              <Input {...register("titulo")} />
            </div>
            <div className="space-y-2 mb-4">
              <Label>Conteúdo (URL/Texto)</Label>
              <Input {...register("conteudo")} placeholder="https://..." />
              {/* Validação visual simples */}
              {!watch("conteudo") && (
                <span className="text-xs text-red-500">Obrigatório</span>
              )}
            </div>
            <div className="space-y-2 mb-4">
              <Label>Legenda</Label>
              <Input {...register("legenda")} />
            </div>
          </>
        );

      case "foto":
        return (
          <>
            <div className="space-y-2 mb-4">
              <Label>Título</Label>
              <Input {...register("titulo")} />
            </div>
            <div className="space-y-2 mb-4">
              <Label>Alinhamento</Label>
              <select
                {...register("alinhamento")}
                className="w-full p-2 border rounded text-sm"
              >
                <option value="left">Esquerda</option>
                <option value="center">Centro</option>
                <option value="right">Direita</option>
              </select>
            </div>
            <div className="space-y-2 mb-4">
              <Label>Upload de Imagem</Label>
              <Controller
                name="conteudo"
                control={control as any}
                defaultValue={component.conteudo ?? ""}
                render={({ field }) => (
                  <div className="space-y-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;

                        // Try upload to server if API is configured
                        const apiUrl =
                          import.meta.env.VITE_PUBLIC_API_URL ||
                          "http://localhost:3000";
                        try {
                          const formData = new FormData();
                          formData.append("image", f);
                          const uploadResp = await fetch(
                            `${apiUrl}/upload-image`,
                            {
                              method: "POST",
                              body: formData,
                            }
                          );
                          if (uploadResp.ok) {
                            const json = await uploadResp.json();
                            const url = json.url;
                            field.onChange(url);
                            onUpdate({ conteudo: url });
                            return;
                          }
                        } catch (err) {
                          // upload fallback - do nothing here, will try base64
                        }

                        // Fallback to base64 embedding
                        const reader = new FileReader();
                        reader.onload = () => {
                          const dataUrl = reader.result as string;
                          field.onChange(dataUrl);
                          onUpdate({ conteudo: dataUrl });
                        };
                        reader.readAsDataURL(f);
                      }}
                    />
                    {field.value ? (
                      <div className="mt-2">
                        <img
                          src={field.value}
                          alt={component.titulo}
                          className="max-w-full"
                        />
                      </div>
                    ) : (
                      <div className="mt-2 h-32 w-full bg-gray-100 flex items-center justify-center text-gray-400">
                        Nenhuma imagem
                      </div>
                    )}
                  </div>
                )}
              />
            </div>
            <div className="space-y-2 mb-4">
              <Label>Legenda</Label>
              <Input {...register("legenda")} />
            </div>
            <div className="space-y-2">
              <Label>Largura (%)</Label>
              <Input type="text" {...register("largura")} placeholder="100%" />
            </div>
          </>
        );

      case "grafico":
        return (
          <>
            <div className="space-y-2 mb-4">
              <Label>Título</Label>
              <Input {...register("titulo")} />
            </div>
            <div className="space-y-2 mb-4">
              <Label>Descrição</Label>
              <Input {...register("descricao")} />
            </div>
            <div className="space-y-2 mb-4">
              <Label>Configuração JSON (Chart.js)</Label>
              <Textarea
                {...register("config")}
                rows={10}
                className="font-mono text-xs"
                placeholder='{ "type": "bar", ... }'
              />
              {/* Validação de JSON */}
              {(() => {
                try {
                  JSON.parse(watch("config"));
                  return (
                    <span className="text-xs text-green-600">JSON Válido</span>
                  );
                } catch (e) {
                  return (
                    <span className="text-xs text-red-500">JSON Inválido</span>
                  );
                }
              })()}
            </div>
          </>
        );

      case "lista":
        return (
          <>
            <div className="space-y-2 mb-4">
              <Label>Título</Label>
              <Input {...register("titulo")} />
            </div>
            <div className="flex items-center gap-2 mb-4">
              <input type="checkbox" {...register("ordenada")} id="ordenada" />
              <Label htmlFor="ordenada">Lista Ordenada (1, 2, 3...)</Label>
            </div>
            <div className="space-y-2">
              <Label>Itens</Label>
              <ArrayField control={control} name="itens" />
            </div>
          </>
        );

      case "info_grid":
        return (
          <>
            <div className="space-y-2 mb-4">
              <Label>Título da Seção</Label>
              <Input {...register("tituloSecao")} />
            </div>
            <div className="space-y-2">
              <Label>Itens (Label / Valor)</Label>
              <KeyValueArrayField control={control} name="itens" />
            </div>
          </>
        );

      case "tabela":
        return (
          <>
            <div className="space-y-2 mb-4">
              <Label>Título</Label>
              <Input {...register("titulo")} />
            </div>

            <div className="space-y-2 mb-4">
              <Label>Colunas (1 por linha)</Label>
              <Controller
                name="colunas"
                control={control as any}
                defaultValue={component.colunas ?? []}
                render={({ field }) => (
                  <Textarea
                    value={(field.value ?? []).join("\n")}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value.split("\n").map((s) => s.trimEnd())
                      )
                    }
                    placeholder="Nome\nIdade\nCargo"
                    rows={4}
                  />
                )}
              />
            </div>

            <div className="space-y-2">
              <Label>
                Linhas (1 linha = 1 linha da tabela; separe colunas com |)
              </Label>
              <Controller
                name="linhas"
                control={control as any}
                defaultValue={component.linhas ?? []}
                render={({ field }) => {
                  const rows: string[][] = Array.isArray(field.value)
                    ? field.value
                    : [];
                  const text = rows
                    .map((r) => (Array.isArray(r) ? r.join(" | ") : ""))
                    .join("\n");

                  return (
                    <Textarea
                      value={text}
                      onChange={(e) => {
                        const parsed = e.target.value
                          .split("\n")
                          .map((line) => line.trim())
                          .filter((line) => line.length > 0)
                          .map((line) =>
                            line.split("|").map((cell) => cell.trim())
                          );
                        field.onChange(parsed);
                      }}
                      placeholder="Alice | 30 | Dev\nBob | 25 | Designer"
                      rows={6}
                      className="font-mono text-xs"
                    />
                  );
                }}
              />
              <div className="text-xs text-muted-foreground">
                Dica: use <span className="font-mono">|</span> para separar
                colunas.
              </div>
            </div>
          </>
        );

      case "assinaturas":
        return (
          <div className="space-y-2">
            <Label>Assinantes</Label>
            <SignaturesArrayField control={control} name="assinantes" />
          </div>
        );

      default:
        return <div>Propriedades não configuradas para este componente.</div>;
    }
  };

  return <form onSubmit={(e) => e.preventDefault()}>{renderFields()}</form>;
}

// Sub-components for arrays
function ArrayField({ control, name }: { control: any; name: string }) {
  return (
    <Controller
      name={name}
      control={control as any}
      defaultValue={[]}
      render={({ field }) => (
        <Textarea
          value={(field.value ?? []).join("\n")}
          onChange={(e) =>
            field.onChange(e.target.value.split("\n").map((s) => s.trimEnd()))
          }
          placeholder="Um item por linha"
          rows={5}
        />
      )}
    />
  );
}

function KeyValueArrayField({ control, name }: { control: any; name: string }) {
  const { fields, append, remove } = useFieldArray({ control, name });

  return (
    <div className="space-y-2">
      {fields.map((field, index) => (
        <div key={field.id} className="flex gap-2 items-start">
          <Controller
            name={`${name}.${index}.label`}
            control={control}
            defaultValue={(field as any).label ?? ""}
            render={({ field: rhfField }) => (
              <Input
                {...rhfField}
                value={rhfField.value ?? ""}
                onChange={(e) => rhfField.onChange(e.target.value)}
                placeholder="Label"
                className="flex-1"
              />
            )}
          />
          <Controller
            name={`${name}.${index}.valor`}
            control={control}
            defaultValue={(field as any).valor ?? ""}
            render={({ field: rhfField }) => (
              <Input
                {...rhfField}
                value={rhfField.value ?? ""}
                onChange={(e) => rhfField.onChange(e.target.value)}
                placeholder="Valor"
                className="flex-1"
              />
            )}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => remove(index)}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => append({ label: "", valor: "" })}
      >
        <Plus size={14} className="mr-2" /> Adicionar Item
      </Button>
    </div>
  );
}

function SignaturesArrayField({
  control,
  name,
}: {
  control: any;
  name: string;
}) {
  const { fields, append, remove } = useFieldArray({ control, name });

  return (
    <div className="space-y-4">
      {fields.map((field, index) => (
        <div key={field.id} className="border p-3 rounded space-y-2 relative">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-2 top-2"
            onClick={() => remove(index)}
          >
            <Trash2 size={14} />
          </Button>
          <Controller
            name={`${name}.${index}.nome`}
            control={control}
            defaultValue={(field as any).nome ?? ""}
            render={({ field: rhfField }) => (
              <Input
                {...rhfField}
                value={rhfField.value ?? ""}
                onChange={(e) => rhfField.onChange(e.target.value)}
                placeholder="Nome"
              />
            )}
          />
          <Controller
            name={`${name}.${index}.cargo`}
            control={control}
            defaultValue={(field as any).cargo ?? ""}
            render={({ field: rhfField }) => (
              <Input
                {...rhfField}
                value={rhfField.value ?? ""}
                onChange={(e) => rhfField.onChange(e.target.value)}
                placeholder="Cargo"
              />
            )}
          />
          <Controller
            name={`${name}.${index}.documento`}
            control={control}
            defaultValue={(field as any).documento ?? ""}
            render={({ field: rhfField }) => (
              <Input
                {...rhfField}
                value={rhfField.value ?? ""}
                onChange={(e) => rhfField.onChange(e.target.value)}
                placeholder="Documento (CPF/CNPJ)"
              />
            )}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => append({ nome: "", cargo: "", documento: "" })}
      >
        <Plus size={14} className="mr-2" /> Adicionar Assinante
      </Button>
    </div>
  );
}

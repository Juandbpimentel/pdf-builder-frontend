import { create } from "zustand";

export type ComponentType =
  | "texto"
  | "tabela"
  | "lista"
  | "info_grid"
  | "grafico"
  | "qrcode"
  | "foto"
  | "assinaturas";

export interface ComponentData {
  id: string;
  componente: ComponentType;
  [key: string]: any;
}

interface BuilderState {
  components: ComponentData[];
  selectedId: string | null;
  templateType: string;
  addComponent: (type: ComponentType) => void;
  removeComponent: (id: string) => void;
  selectComponent: (id: string | null) => void;
  updateComponent: (id: string, data: any) => void;
  moveComponent: (dragIndex: number, hoverIndex: number) => void;
  setTemplateType: (type: string) => void;
  setComponents: (components: ComponentData[]) => void;
}

const getDefaultData = (type: ComponentType) => {
  switch (type) {
    case "texto":
      return {
        titulo: "Novo Título",
        conteudo: "<p>Edite este texto...</p>",
        alinhamento: "left",
        tamanhoFonte: 14,
        cor: "#000000",
        modoEditor: "wysiwyg", // 'wysiwyg' or 'html'
      };
    case "qrcode":
      return {
        titulo: "Meu QR Code",
        conteudo: "https://example.com",
        legenda: "Escaneie-me",
        alinhamento: "center",
      };
    case "grafico":
      return {
        titulo: "Vendas Mensais",
        descricao: "Comparativo 2024",
        config: JSON.stringify(
          {
            type: "bar",
            data: {
              labels: ["Jan", "Fev", "Mar"],
              datasets: [
                {
                  label: "Vendas",
                  data: [10, 20, 15],
                  backgroundColor: "#3b82f6",
                },
              ],
            },
          },
          null,
          2
        ),
      };
    case "lista":
      return {
        titulo: "Lista de Itens",
        ordenada: false,
        itens: ["Item 1", "Item 2", "Item 3"],
      };
    case "tabela":
      return {
        titulo: "Tabela de Dados",
        colunas: ["Nome", "Idade", "Cargo"],
        linhas: [
          ["Alice", "30", "Dev"],
          ["Bob", "25", "Designer"],
        ],
      };
    case "info_grid":
      return {
        tituloSecao: "Informações Gerais",
        itens: [
          { label: "Cliente", valor: "Empresa X" },
          { label: "Data", valor: "12/12/2025" },
        ],
      };
    case "foto":
      return {
        titulo: "Imagem",
        conteudo: "",
        alinhamento: "center",
        largura: "100%",
      };
    case "assinaturas":
      return {
        assinantes: [
          { nome: "João Silva", cargo: "Diretor", documento: "123.456.789-00" },
        ],
      };
    default:
      return {};
  }
};

export const useBuilderStore = create<BuilderState>((set) => ({
  components: [],
  selectedId: null,
  templateType: "builder",

  addComponent: (type) =>
    set((state) => ({
      components: [
        ...state.components,
        {
          id: crypto.randomUUID(),
          componente: type,
          ...getDefaultData(type),
        },
      ],
    })),

  removeComponent: (id) =>
    set((state) => ({
      components: state.components.filter((c) => c.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    })),

  selectComponent: (id) => set({ selectedId: id }),

  updateComponent: (id, data) =>
    set((state) => ({
      components: state.components.map((c) =>
        c.id === id ? { ...c, ...data } : c
      ),
    })),

  moveComponent: (dragIndex, hoverIndex) =>
    set((state) => {
      const newComponents = [...state.components];
      const [removed] = newComponents.splice(dragIndex, 1);
      newComponents.splice(hoverIndex, 0, removed);
      return { components: newComponents };
    }),

  setTemplateType: (type) => set({ templateType: type }),
  setComponents: (components) => set({ components }),
}));

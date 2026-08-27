import { allTools, type VentureTool } from "./tools";

declare global {
  interface Document {
    modelContext?: {
      registerTool: (tool: {
        name: string;
        description: string;
        inputSchema?: Record<string, unknown>;
        annotations?: { readOnlyHint: boolean };
        execute: (input: unknown) => Promise<unknown>;
      }) => void;
    };
  }
}

let registered = false;

export const registerWebMCPTools = (): { supported: boolean; count: number } => {
  if (registered) return { supported: Boolean(document.modelContext), count: allTools.length };
  const context = document.modelContext;
  if (!context?.registerTool) return { supported: false, count: 0 };
  allTools.forEach((tool: VentureTool) => context.registerTool({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema,
    annotations: tool.annotations,
    execute: tool.execute,
  }));
  registered = true;
  return { supported: true, count: allTools.length };
};

export const localDirectorAdapter = {
  invoke: async (name: string, input: unknown) => {
    const tool = allTools.find((candidate) => candidate.name === name);
    if (!tool) throw new Error(`Unknown Venture tool: ${name}`);
    return tool.execute(input);
  },
};

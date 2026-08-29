import { allTools, type VentureTool } from "./tools";

declare global {
  interface Document {
    modelContext?: {
      registerTool: (tool: {
        name: string;
        description: string;
        inputSchema?: Record<string, unknown>;
        annotations?: { readOnlyHint: boolean };
        execute: (input: unknown, options?: { signal?: AbortSignal }) => Promise<unknown>;
      }, options?: { signal?: AbortSignal }) => Promise<void> | void;
    };
  }
}

let registered = false;
let registrationPromise: Promise<{ supported: boolean; count: number; error?: string }> | undefined;

export const registerWebMCPTools = async (): Promise<{ supported: boolean; count: number; error?: string }> => {
  if (registered) return { supported: true, count: allTools.length };
  if (registrationPromise) return registrationPromise;
  const context = document.modelContext;
  if (!context?.registerTool) return { supported: false, count: 0 };
  registrationPromise = (async () => {
    try {
      await Promise.all(allTools.map((tool: VentureTool) => context.registerTool({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: tool.annotations,
        execute: tool.execute,
      })));
      registered = true;
      return { supported: true, count: allTools.length };
    } catch (error) {
      registrationPromise = undefined;
      return {
        supported: false,
        count: 0,
        error: error instanceof Error ? error.message : "WebMCP registration failed.",
      };
    }
  })();
  return registrationPromise;
};

export const localDirectorAdapter = {
  invoke: async (name: string, input: unknown) => {
    const tool = allTools.find((candidate) => candidate.name === name);
    if (!tool) throw new Error(`Unknown LIFE//SHIFT tool: ${name}`);
    return tool.execute(input);
  },
};

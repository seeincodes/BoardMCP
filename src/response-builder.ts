import { z } from "zod";

export const ToolResponseSchema = z.object({
  summary: z.string(),
  api_signature: z.string(),
  code_example: z.string(),
  parameters: z.array(
    z.object({
      name: z.string(),
      type: z.string(),
      description: z.string(),
      required: z.boolean(),
    })
  ),
  returns: z.object({
    type: z.string(),
    description: z.string(),
  }),
  caveats: z.array(z.string()),
  related_tools: z.array(z.string()),
  since_version: z.string(),
});

export type ToolResponse = z.infer<typeof ToolResponseSchema>;

export function buildToolResponse(response: ToolResponse) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(response, null, 2),
      },
    ],
  };
}

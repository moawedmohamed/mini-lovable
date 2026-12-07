import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    OLLAMA_BASE_URL: z.string().url(),
    OLLAMA_MODEL: z.string().min(1),
    AGENT_MAX_ITERATIONS: z.coerce.number().int().positive().default(20),
});

export const env = envSchema.parse(process.env);

import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    OLLAMA_BASE_URL: z.string().url(),
    OLLAMA_MODEL: z.string().min(1),
});

export const env = envSchema.parse(process.env);

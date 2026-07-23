import * as dotenv from "dotenv";
import * as path from "path";

// Load environment variables from .env.development file
dotenv.config({ path: path.resolve(process.cwd(), ".env.development") });

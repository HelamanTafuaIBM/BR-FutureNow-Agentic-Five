import { devConfig } from "./config.dev";
import { prodConfig } from "./config.prod";

export type AppConfig = typeof devConfig;

const isProduction =
    typeof process !== "undefined" &&
    process.env &&
    process.env.NODE_ENV === "production";

export const appConfig: AppConfig = isProduction ? prodConfig : devConfig;

// Made with Bob
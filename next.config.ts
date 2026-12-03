import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { basePath } from "./src/lib/liftmas";

const nextConfig: NextConfig = { basePath };
export default createNextIntlPlugin()(nextConfig);

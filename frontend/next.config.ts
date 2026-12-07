import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Genera .next/standalone: un server.js con solo las dependencias necesarias (para el contenedor de Azure).
  output: "standalone",
};

export default nextConfig;

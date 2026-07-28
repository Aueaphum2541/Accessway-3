import type { NextConfig } from "next";

const repositoryName = process.env.GITHUB_REPOSITORY?.split("/").at(-1) ?? "";
const isGitHubPagesBuild = process.env.GITHUB_ACTIONS === "true";
const isUserOrOrganizationSite = repositoryName.endsWith(".github.io");
const detectedRepositoryBasePath =
  repositoryName && !isUserOrOrganizationSite ? `/${repositoryName}` : "";
const basePath = isGitHubPagesBuild
  ? (process.env.GITHUB_PAGES_BASE_PATH ?? detectedRepositoryBasePath)
  : "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

/** Statischer Export für GitHub Pages. NEXT_PUBLIC_BASE_PATH z. B. "/kupplung" (leer für lokale Entwicklung). */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** @type {import('next').NextConfig} */
export default { reactStrictMode: true, output: "export", basePath, trailingSlash: true, images: { unoptimized: true } };

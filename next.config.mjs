/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false, // sol alttaki "N" geliştirici simgesini gizler
  // Paylaşım önizlemesi bu yazı tiplerini çalışırken okur; Vercel paketine eklenmeleri gerekir
  outputFileTracingIncludes: { "/**": ["./src/assets/fonts/*.woff"] },
};

export default nextConfig;

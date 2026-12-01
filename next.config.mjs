/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Leaflet / Calcite sont des composants côté client : on évite toute
  // tentative d'évaluation pendant le SSR via dynamic(..., { ssr: false })
  // dans les composants concernés. Aucun appel externe par défaut.
  experimental: {
    // Garde le bundle lisible en dev ; en production Next optimise seul.
  },
};

export default nextConfig;

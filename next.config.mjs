

const nextConfig = {
  reactStrictMode: true,
  // Allow maplibre-gl to bundle correctly
  transpilePackages: ['maplibre-gl'],
  webpack(config) {
    // maplibre-gl uses worker-loader internally; mark it as external in server builds
    config.resolve.alias = {
      ...config.resolve.alias,
      'maplibre-gl': 'maplibre-gl',
    }
    return config
  },
}

export default nextConfig

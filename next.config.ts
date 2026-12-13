import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    allowedDevOrigins: ['127.0.0.1'],
    reactCompiler: true,
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '*',
                port: '',
                pathname: '/**',
            },
        ],
    },
};

export default nextConfig;

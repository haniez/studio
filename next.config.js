/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '**',
      },
      {
        protocol: 'https',
        hostname: 'i.postimg.cc',
        port: '',
        pathname: '**',
      },
       {
        protocol: 'https',
        hostname: 'files.catbox.moe',
        port: '',
        pathname: '**',
      },
      {
        protocol: 'https',
        hostname: 'down-my.img.susercontent.com',
        port: '',
        pathname: '**',
      }
    ],
  },
};

module.exports = nextConfig;

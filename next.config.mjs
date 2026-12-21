/** @type {import('next').NextConfig} */
const nextConfig = {
  
  allowedDevOrigins: process.env.DEV_ALLOWED_ORIGIN
    ? [process.env.DEV_ALLOWED_ORIGIN]
    : [],
};

export default nextConfig;

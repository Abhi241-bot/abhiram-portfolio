/** @type {import('next').NextConfig} */
const nextConfig = {
  // The page drives a single imperative Three.js/GSAP world (ported from the
  // reference site). Strict-mode double mounting in dev would build it twice.
  reactStrictMode: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

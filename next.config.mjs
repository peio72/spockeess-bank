/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pages are rendered on the server from the bank's API. Data is never cached unless a component asks
  // for it, and whatever waits for it sits in a Suspense boundary, so the rest of the page shows at once.
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;

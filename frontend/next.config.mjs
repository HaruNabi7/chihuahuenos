const api = process.env.BACKEND_URL || 'http://localhost:4000';

export default {
  poweredByHeader: false,
  async rewrites() {
    return [{ source: '/api/chihuahuenos/:path*', destination: api + '/:path*' }];
  },
};

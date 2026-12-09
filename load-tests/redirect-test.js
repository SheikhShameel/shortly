import http from 'k6/http';
import { check } from 'k6';

export const options = {
  stages: [
    { duration: '15s', target: 20 },
    { duration: '30s', target: 100 },
    { duration: '30s', target: 200 },
    { duration: '15s', target: 0 },
  ],

  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const response = http.get(
    'http://host.docker.internal:8080/docker-test-3',
    {
      redirects: 0,
      tags: { endpoint: 'redirect' },
    }
  );

  check(response, {
    'response is 302': (res) => res.status === 302,
    'location is correct': (res) =>
      res.headers.Location === 'https://github.com',
  });
}
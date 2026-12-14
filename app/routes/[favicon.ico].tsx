/**
 * /favicon.ico — what browsers and Google ask for when no icon is declared.
 * Oxygen does not serve public/favicon.ico at the root, so point it at the
 * Reda Studio flower.
 */
export function loader() {
  return new Response(null, {
    status: 301,
    headers: {
      Location: '/favicon-reda.ico?v=2',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

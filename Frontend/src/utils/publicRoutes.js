export const isPublicSpectatorRoute = (pathname = '') => {
  const path = String(pathname || '').trim();
  return (
    path === '/live' ||
    path.startsWith('/live/') ||
    path.startsWith('/tournament/') ||
    path.startsWith('/broadcast/')
  );
};

export const isCanonicalPublicSpectatorRoute = (pathname = '') => {
  const path = String(pathname || '').trim();
  return (
    path.startsWith('/live/') ||
    path.startsWith('/tournament/') ||
    path.startsWith('/broadcast/')
  );
};

export const isPublicPagePath = (pathname = '') => {
  const path = String(pathname || '').trim();
  return (
    path === '/' ||
    path.startsWith('/register/') ||
    path === '/live' ||
    path.startsWith('/live/') ||
    path.startsWith('/tournament/') ||
    path.startsWith('/broadcast/') ||
    path === '/remote-bidding' ||
    path === '/forgot-password' ||
    path.startsWith('/reset-password/')
  );
};

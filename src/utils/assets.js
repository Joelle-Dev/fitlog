export function assetUrl(path) {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/?$/, '/')}${String(path).replace(/^\//, '')}`;
}

export function logoSrc() {
  const version = typeof __APP_ICON_VERSION__ === 'string' ? __APP_ICON_VERSION__ : '';
  return `${assetUrl('icons/logo.png')}${version ? `?v=${version}` : ''}`;
}

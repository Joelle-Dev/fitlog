export function assetUrl(path) {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/?$/, '/')}${String(path).replace(/^\//, '')}`;
}

function iconSrc(path) {
  const version = typeof __APP_ICON_VERSION__ === 'string' ? __APP_ICON_VERSION__ : '';
  return `${assetUrl(path)}${version ? `?v=${version}` : ''}`;
}

export function logoSrc() {
  return iconSrc('icons/logo.jpg');
}

export function logoBodySrc() {
  return iconSrc('icons/logo-body.jpg');
}

export function logoArmSrc() {
  return iconSrc('icons/logo-arm.png');
}

const base = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** An internal link, whatever BASE_URL ends with. */
export const href = (path = '') => `${base}/${path.replace(/^\/+/, '')}`;

export const REPO = 'https://github.com/CodexManvik/discord-plugins';

/**
 * Every internal URL is built here so the GitHub Pages base (/rsr-league/)
 * is applied in one place. Use these helpers instead of hard-coded hrefs.
 */
const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const url = (path = ''): string => BASE + path.replace(/^\//, '');

export const paths = {
  home: () => url(''),
  calendar: () => url('calendar/'),
  about: () => url('about/'),
  championship: (champ: number) => url(`${champ}/`),
  standings: (champ: number, league: string) => url(`${champ}/${league}/`),
  tour: (champ: number, league: string, n: number) => url(`${champ}/${league}/tour-${n}/`),
};

export const REPO_URL = 'https://github.com/GioRusishvili/rsr-league';

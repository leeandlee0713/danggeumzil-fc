export const asset = (file: string) => import.meta.env.BASE_URL + 'assets/' + file

export const LOGO = {
  color: asset('logo-dgz.svg'),
  white: asset('logo-dgz-white.svg'),
}

export const asset = (file: string) => import.meta.env.BASE_URL + 'assets/' + file

export const LOGO = {
  color: asset('logo-dg.svg'),
  white: asset('logo-dg-white.svg'),
}

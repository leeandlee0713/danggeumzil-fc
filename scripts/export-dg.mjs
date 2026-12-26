// Run with Node.js 24+ after adjusting the master lettering.
import { writeFileSync } from 'node:fs'
import { dg } from '../src/artwork/dg.ts'

function render(mono) {
  const border = mono
    ? `<path fill="#FFFFFF" fill-rule="evenodd" d="${dg.outer}${dg.red}"/>`
    : `<path fill="#5A0B18" d="${dg.outer}"/>
  <path fill="#C8102E" d="${dg.red}"/>
  <path fill="#5A0B18" d="${dg.core}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 144" role="img" aria-labelledby="title">
  <title id="title">DG · 당금질FC</title>
  ${border}
  <g fill="${mono ? '#FFFFFF' : '#FAF6EE'}" fill-rule="evenodd">
    <path d="${dg.d}"/>
    <path d="${dg.g}"/>
  </g>
</svg>
`
}
for (const mono of [false, true]) {
  const path = new URL(`../public/assets/logo-dg${mono ? '-white' : ''}.svg`, import.meta.url)
  writeFileSync(path, render(mono))
}

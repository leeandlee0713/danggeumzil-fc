import { useId } from 'react'
import { LOGO } from '../brand'

const outline =
  'M234 35 Q300 24 366 35 L381 46 469 73 Q492 79 506 102 L590 226 484 286 450 229 452 366 460 471 469 568 Q391 588 299 581 Q202 589 131 568 L142 464 148 345 150 229 116 286 10 226 94 102 Q108 79 131 73 L219 46Z'

// A reusable, hand-drawn strip of dry paint. Thin slits follow the fabric vertically.
function Paint({ id }: { id: string }) {
  return (
    <g id={id} fill="currentColor" fillRule="evenodd">
      <path d="M-42 -4L-38 92 -42 64 -41 208 -39 183 -43 316 -37 274 -41 435 -36 398 -40 605H38L40 502 36 525 42 319 38 332 41 216 38 237 43 79 39 116 43 -4ZM-34 45L-32 162 -36 119ZM34 138L32 280 36 208ZM-32 382L-36 498 -31 465ZM30 405L35 517 31 473ZM-25 242L-28 299 -24 278ZM24 58L26 117 28 43Z" />
      <path d="M-46 5L-43 113 -47 191ZM-45 198L-44 302 -48 372ZM-45 370L-43 532 -48 580ZM44 45L48 234 43 158ZM44 260L48 422 42 391ZM46 406L46 588 41 546ZM-51 505L-49 560 -52 543ZM50 33L49 93 52 78ZM-50 114L-50 160 -52 147Z" />
      <path
        stroke="currentColor"
        strokeWidth="1.2"
        d="M-50 252L-50 342M47 479L44 573M-42 428L-46 497M46 237L43 283M-46 45L-44 128M50 305L48 376M-44 551L-43 590"
      />
    </g>
  )
}

export function Kit({
  number,
  className = '',
  detail = false,
}: {
  number?: number
  className?: string
  detail?: boolean
}) {
  const id = useId().replace(/:/g, '')
  const url = (key: string) => 'url(#' + id + key + ')'
  const back = number !== undefined
  return (
    <svg
      className={className}
      viewBox="0 0 600 610"
      role="img"
      aria-label={
        back
          ? '당금질FC 홈 유니폼 등번호 ' + number
          : '당금질FC 레드·화이트 브러시 스트라이프 홈 유니폼'
      }
    >
      <defs>
        <path id={id + 'tee'} d={outline} />
        <clipPath id={id + 'mask'}>
          <use href={'#' + id + 'tee'} />
        </clipPath>
        <Paint id={id + 'paint'} />
        <linearGradient id={id + 'folds'}>
          <stop stopColor="#22010b" stopOpacity=".28" />
          <stop offset=".09" stopColor="white" stopOpacity=".12" />
          <stop offset=".15" stopColor="#250008" stopOpacity=".05" />
          <stop offset=".245" stopColor="#1e0006" stopOpacity=".45" />
          <stop offset=".31" stopColor="#110008" stopOpacity=".03" />
          <stop offset=".4" stopColor="white" stopOpacity=".1" />
          <stop offset=".46" stopColor="#300410" stopOpacity=".09" />
          <stop offset=".57" stopColor="white" stopOpacity=".09" />
          <stop offset=".66" stopColor="#290309" stopOpacity=".05" />
          <stop offset=".76" stopColor="#180009" stopOpacity=".42" />
          <stop offset=".8" stopColor="#24000b" stopOpacity=".1" />
          <stop offset=".92" stopColor="white" stopOpacity=".12" />
          <stop offset="1" stopColor="#270314" stopOpacity=".33" />
        </linearGradient>
        <linearGradient id={id + 'hem'} x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".35" />
          <stop offset=".15" stopColor="#fff" stopOpacity="0" />
          <stop offset=".6" stopColor="#130005" stopOpacity=".02" />
          <stop offset="1" stopColor="#10020a" stopOpacity=".23" />
        </linearGradient>
        <linearGradient id={id + 'rim'} x2=".3" y2="1">
          <stop stopColor="#ccc9cb" />
          <stop offset=".35" stopColor="#fafafa" />
          <stop offset=".75" stopColor="#fff" />
          <stop offset="1" stopColor="#d4d0d3" />
        </linearGradient>
        <pattern id={id + 'mesh'} width="4" height="5" patternUnits="userSpaceOnUse">
          <path fill="#22000a" opacity=".26" d="M0 0h1v2H0zm2 3h1v2H2z" />
          <path stroke="#fff" opacity=".33" strokeWidth=".65" d="M1 0v2m2 1v2" />
        </pattern>
      </defs>
      <use href={'#' + id + 'tee'} fill="white" stroke="#989497" strokeWidth="1" />
      <g clipPath={url('mask')}>
        <g color="#cc0c29">
          <use href={'#' + id + 'paint'} x="300" />
          <use href={'#' + id + 'paint'} transform="translate(163 -7) skewX(1.2)" />
          <use href={'#' + id + 'paint'} transform="translate(437 -7) skewX(-1.2)" />
          <path fill="#cc0c29" d="M0 0H121L148 188 81 330H0ZM600 0H479L452 188 519 330H600Z" />
          <path
            d="M20 267L109 92 119 99 24 277ZM575 265L486 91 479 99 563 278"
            fill="#fff"
            opacity=".72"
          />
        </g>
        <path
          d="M2 198L137 271 117 302 1 245ZM598 198L463 271 483 302 599 245Z"
          fill={url('rim')}
        />
        <path
          d="M8 210L130 276M13 221L120 281M592 210L470 276M587 221L480 281M127 559Q290 584 473 559M127 562Q290 587 473 562"
          stroke="#28010b"
          strokeWidth="1.3"
          opacity=".4"
          fill="none"
          strokeDasharray="2 1"
        />
        <path
          d="M120 75Q129 106 141 138Q154 192 151 237M480 75Q471 106 459 138Q446 192 449 237M129 83L220 56M471 83L380 56"
          fill="none"
          stroke="#330105"
          strokeOpacity=".4"
          strokeWidth="2"
        />
        <path
          d="M117 73Q150 170 148 235M483 73Q450 170 452 235M129 81L220 54M471 81L380 54"
          fill="none"
          stroke="white"
          strokeOpacity=".57"
          strokeWidth="1.6"
          strokeDasharray="2 1"
        />
        <path
          d="M149 238L125 94 159 196 237 262 153 209 197 333 156 251 144 535 115 512ZM451 238L475 94 441 196 363 262 447 209 403 333 444 251 456 535 485 512Z"
          fill="#2b000a"
          opacity=".19"
        />
        <path
          d="M157 156L132 87 219 212ZM443 156L468 87 381 212ZM132 378L242 575 181 490ZM468 378L358 575 419 490ZM152 373L241 414 159 362ZM448 373L359 414 441 362Z"
          opacity=".18"
          fill="white"
        />
        <path fill={url('folds')} d="M0 0H600V600H0Z" />
        <path fill={url('hem')} d="M0 0H600V600H0Z" />
        {detail && <path fill={url('mesh')} d="M0 0H600V600H0Z" />}
        {!back && (
          <g>
            <path d="M234 36Q300 23 366 36Q343 94 300 99Q257 94 234 36Z" fill="#450911" />
            <path d="M231 38Q300 25 369 38L359 51Q300 40 241 51Z" fill="#beb8b6" />
            <path
              d="M219 46L234 31Q249 82 300 83Q351 82 366 31L381 46Q366 106 300 106Q234 106 219 46Z"
              fill={url('rim')}
              stroke="#dddddc"
            />
            <path
              d="M225 43Q241 100 300 100Q359 100 375 43"
              fill="none"
              stroke="#d1cecc"
              strokeWidth="1.4"
              strokeDasharray="2"
            />
            <image href={LOGO.color} x="354" y="140" width="62" height="38" />
            <text
              x="300"
              y="269"
              textLength="268"
              lengthAdjust="spacingAndGlyphs"
              fontFamily="Barlow Condensed, sans-serif"
              fontWeight="900"
              fontSize="60"
              fill="#101010"
              stroke="white"
              strokeWidth="7.5"
              paintOrder="stroke"
              textAnchor="middle"
            >
              DANGGUMZIL
            </text>
          </g>
        )}
        {back && (
          <>
            <path d="M215 43Q300 63 385 43L370 23H230Z" fill="white" />
            <text
              x="300"
              y="385"
              textAnchor="middle"
              fontFamily="Barlow Condensed,sans-serif"
              fontSize="261"
              fontWeight="800"
              stroke="white"
              strokeWidth="16"
              fill="#111"
              paintOrder="stroke"
            >
              {number}
            </text>
          </>
        )}
      </g>
    </svg>
  )
}

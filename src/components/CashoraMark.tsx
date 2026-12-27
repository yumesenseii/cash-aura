import { useId } from "react";

/**
 * The Cashora symbol, drawn in layers so each part can move.
 * With `animated`, the C draws itself, the wallet pops in and the bills rise.
 */
export function CashoraMark({
  animated = false,
  className = "",
}: {
  animated?: boolean;
  className?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const fill = (name: string) => `url(#${id}${name})`;

  return (
    <svg
      viewBox="36 50 440 410"
      aria-hidden
      className={`${animated ? "mark-animated" : ""} ${className}`}
    >
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#2f6a92" />
          <stop offset="1" stopColor="#4b93bd" />
        </linearGradient>
        <linearGradient id={`${id}leaf`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#4f94bb" />
          <stop offset="1" stopColor="#83bdd9" />
        </linearGradient>
        <linearGradient id={`${id}wallet`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#b87653" />
          <stop offset="1" stopColor="#87502f" />
        </linearGradient>
        <mask
          id={`${id}draw`}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="512"
          height="512"
        >
          <path
            className="mark-draw"
            d="M405 128C360 88 310 96 262 100C165 104 96 172 96 262C96 350 160 402 215 402C255 400 290 385 330 350"
            fill="none"
            stroke="#fff"
            strokeWidth="130"
            pathLength={1}
          />
        </mask>
      </defs>
      <path
        mask={animated ? fill("draw") : undefined}
        fill={fill("c")}
        d="M383 100C350 76 308 64 264 65C145 67 51 155 51 265C51 360 118 433 200 432C240 430 275 405 300 371C288 373 270 373 255 370C190 356 141 312 141 255C141 190 195 137 262 137C292 137 318 144 338 154Q345 157 350 151L386 113Q390 106 383 100Z"
      />
      <g className="mark-wallet">
        <path
          fill="#5b3725"
          d="M153 258Q155 240 175 238L350 229Q366 229 369 238L352 258L180 276Z"
        />
        <g className="mark-bills">
          <path
            fill="#3d82a9"
            d="M160 234Q161 223 172 217C210 191 255 175 302 164Q313 162 315 172L324 262L166 272Z"
          />
          <path
            fill="#f4dfc7"
            stroke="#fff8ea"
            strokeWidth="6"
            d="M184 226Q184 217 194 214C240 198 295 191 339 188Q347 188 348 196L353 262L191 274Z"
          />
          <path
            fill="none"
            stroke="#99593a"
            strokeWidth="9"
            strokeLinejoin="round"
            d="M269 264V218H283A13 13 0 0 1 283 244H269M255 226H305M255 236H305"
          />
        </g>
        <path
          fill={fill("wallet")}
          d="M153 256Q163 274 200 272C255 269 320 262 352 250Q366 244 369 236Q371 252 367 276Q376 275 376 284V318C340 350 300 373 255 372C205 368 172 346 164 318Z"
        />
        <path
          fill="none"
          stroke="#e0b08e"
          strokeWidth="3.5"
          strokeDasharray="11 7"
          d="M168 288C230 290 300 282 360 266"
        />
        <path
          fill="#a5684a"
          stroke="#7d4a30"
          strokeWidth="2.5"
          d="M376 276Q350 282 334 288Q306 293 305 314Q307 337 334 339Q352 336 376 318Z"
        />
        <circle cx="327" cy="314" r="13" fill="#e2b78c" />
      </g>
      <path
        className="mark-leaf"
        fill={fill("leaf")}
        d="M196 437C270 438 300 395 345 350C375 322 410 310 439 315Q444 316 443 323C430 370 400 410 350 432C305 448 245 448 196 437Z"
      />
      <path
        className="mark-sparks"
        fill="none"
        stroke="#b67c59"
        strokeWidth="18"
        strokeLinecap="round"
        pathLength={1}
        d="M389 199L413 162M410 228L453 207M417 263L444 271"
      />
    </svg>
  );
}

/** The symbol in a round cream badge: Cashora's avatar. */
export function CashoraAvatar({
  size,
  animated = false,
}: {
  size: number;
  animated?: boolean;
}) {
  return (
    <span
      className={`avatar-badge ${animated ? "avatar-in" : ""}`}
      style={{ width: size, height: size }}
    >
      <CashoraMark animated={animated} className="w-[74%]" />
    </span>
  );
}

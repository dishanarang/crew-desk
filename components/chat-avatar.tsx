import { Avatar, Style } from "@dicebear/core"
import critters from "@dicebear/styles/critters.json" with { type: "json" }
import Image from "next/image"

import { cn } from "@/lib/utils"

// Parse the style once per module and reuse it for every avatar.
const style = new Style(critters)

const SIZE = 32

type ChatAvatarProps = {
  /** Same seed, same face: pass something stable, such as a bot's avatar seed. */
  seed: string
  /** Turns on the style's built-in animation; it respects reduced motion. */
  animated?: boolean
  /** Resize or position it, e.g. `size-10`. */
  className?: string
}

export function ChatAvatar({
  seed,
  animated = false,
  className,
}: ChatAvatarProps) {
  const src = new Avatar(style, {
    seed,
    size: SIZE,
    animation: animated,
  }).toDataUri()

  return (
    <Image
      src={src}
      alt=""
      width={SIZE}
      height={SIZE}
      // next/image never optimizes SVG; serve the data URI as-is.
      unoptimized
      className={cn("size-8 shrink-0 rounded-full", className)}
    />
  )
}

import { cn } from "@/lib/utils"

// Two square frames: portrait on the left, character on the right.
const sideClass =
  "absolute inset-0 bg-[url('/whale-coin.png')] bg-size-[200%_100%] bg-no-repeat backface-hidden [image-rendering:pixelated]"

export function CastCoin({ rotation, delay }: { rotation: number; delay: number }) {
  return (
    <div className="perspective-midrange" aria-hidden="true">
      <div
        className="relative size-24 transform-3d motion-safe:transition-transform motion-safe:duration-800 motion-safe:ease-out motion-reduce:transition-none"
        style={{ transform: `rotateY(${rotation}deg)`, transitionDelay: `${delay}ms` }}
      >
        <div className={cn(sideClass, "bg-right")} />
        <div className={cn(sideClass, "transform-[rotateY(180deg)] bg-left")} />
      </div>
    </div>
  )
}

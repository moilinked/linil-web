import { cn } from "@/lib/utils"

export function CoinPlaceholder({ rotation, delay }: { rotation: number; delay: number }) {
  return (
    <div className="perspective-midrange">
      <div
        className="relative size-24 transform-3d motion-safe:transition-transform motion-safe:duration-800 motion-safe:ease-out motion-reduce:transition-none"
        style={{ transform: `rotateY(${rotation}deg)`, transitionDelay: `${delay}ms` }}
      >
        <CoinSide label="字" />
        <CoinSide label="背" flipped />
      </div>
    </div>
  )
}

function CoinSide({ label, flipped = false }: { label: string; flipped?: boolean }) {
  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center rounded-full border-4 border-[#8a6a32] bg-[#c4a15a] text-lg font-semibold text-[#3f2d10] backface-hidden",
        flipped && "transform-[rotateY(180deg)]",
      )}
    >
      <span className="absolute top-4">{label}</span>
      <span aria-hidden="true" className="size-5 rotate-45 bg-background" />
    </div>
  )
}

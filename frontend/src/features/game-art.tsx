export function GameArt({ name, className = '' }: { name: string; className?: string }) {
  return <img className={`game-art ${className}`} src={`/games/${name}.webp`} alt="" draggable={false} />
}

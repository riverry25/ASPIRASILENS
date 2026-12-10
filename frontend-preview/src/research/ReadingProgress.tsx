import { useEffect, useRef, useState } from 'react'
export default function ReadingProgress({ articleId }: { articleId: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const article = ref.current?.closest('article')
    if (!article) return
    let frame = 0
    const measure = () => {
      frame = 0
      const rect = article.getBoundingClientRect()
      const distance = Math.max(1, rect.height - Math.min(window.innerHeight * 0.7, rect.height * 0.7))
      setProgress(Math.min(100, Math.max(0, Math.round(((70 - rect.top) / distance) * 100))))
    }
    const update = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    const observer = new ResizeObserver(update)
    observer.observe(article)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [articleId])
  return (
    <div ref={ref} className="r-read-meter">
      <span>Progres baca</span>
      <progress aria-label="Progres membaca artikel" max={100} value={progress} />
      <strong>{progress}%</strong>
    </div>
  )
}

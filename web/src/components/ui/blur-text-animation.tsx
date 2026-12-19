"use client"

import { useEffect, useMemo, useRef, useState, type ElementType } from "react"

interface WordData {
  text: string
  duration: number
  delay: number
  blur: number
  scale?: number
}

interface BlurTextAnimationProps {
  text?: string
  words?: WordData[]
  className?: string
  fontSize?: string
  fontFamily?: string
  textColor?: string
  animationDelay?: number
  repeat?: boolean
  as?: ElementType
}

export default function BlurTextAnimation({
  text = "Elegant blur animation that brings your words to life with cinematic transitions.",
  words,
  className = "",
  fontSize = "text-4xl md:text-5xl lg:text-6xl",
  fontFamily = "font-['Avenir_Next',_'Avenir',_system-ui,_sans-serif]",
  textColor = "text-white",
  animationDelay = 4000,
  repeat = true,
  as: Tag = "p",
}: BlurTextAnimationProps) {
  const embedded = className.length > 0
  const [isAnimating, setIsAnimating] = useState(() => {
    if (typeof window === "undefined") return false
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
  })
  const animationTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const resetTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const textWords = useMemo(() => {
    if (words) return words

    const splitWords = text.split(" ")
    const totalWords = splitWords.length

    return splitWords.map((word, index) => {
      const progress = index / totalWords
      const exponentialDelay = Math.pow(progress, 0.8) * 0.5
      const baseDelay = index * 0.06
      const microVariation = (Math.random() - 0.5) * 0.05

      return {
        text: word,
        duration: 2.2 + Math.cos(index * 0.3) * 0.3,
        delay: baseDelay + exponentialDelay + microVariation,
        blur: 12 + Math.floor(Math.random() * 8),
        scale: 0.9 + Math.sin(index * 0.2) * 0.05,
      }
    })
  }, [text, words])

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsAnimating(true)
      return
    }

    const startAnimation = () => {
      setTimeout(() => {
        setIsAnimating(true)
      }, 200)

      let maxTime = 0
      textWords.forEach((word) => {
        const totalTime = word.delay + word.duration
        maxTime = Math.max(maxTime, totalTime)
      })

      animationTimeoutRef.current = setTimeout(() => {
        if (!repeat) return
        setIsAnimating(false)

        resetTimeoutRef.current = setTimeout(() => {
          startAnimation()
        }, animationDelay)
      }, (maxTime + 1) * 1000)
    }

    startAnimation()

    return () => {
      if (animationTimeoutRef.current) clearTimeout(animationTimeoutRef.current)
      if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current)
    }
  }, [textWords, animationDelay, repeat])

  return (
    <div className={embedded ? className : `flex items-center justify-center min-h-screen bg-black ${className}`}>
      <div className={embedded ? undefined : "text-center max-w-5xl px-8"}>
        <Tag className={embedded ? undefined : `${textColor} ${fontSize} ${fontFamily} font-light leading-relaxed tracking-wide`}>
          {textWords.map((word, index) => (
            <span
              key={index}
              className={`inline-block transition-all ${isAnimating ? "opacity-100" : "opacity-0"}`}
              style={{
                transitionDuration: `${word.duration}s`,
                transitionDelay: `${word.delay}s`,
                transitionTimingFunction: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
                filter: isAnimating ? "blur(0px) brightness(1)" : `blur(${word.blur}px) brightness(0.6)`,
                transform: isAnimating
                  ? "translateY(0) scale(1) rotateX(0deg)"
                  : `translateY(20px) scale(${word.scale || 1}) rotateX(-15deg)`,
                marginRight: "0.35em",
                willChange: "filter, transform, opacity",
                transformStyle: "preserve-3d",
                backfaceVisibility: "hidden",
                textShadow: embedded
                  ? undefined
                  : isAnimating
                    ? "0 2px 8px rgba(255,255,255,0.1)"
                    : "0 0 40px rgba(255,255,255,0.4)",
              }}
            >
              {word.text}
            </span>
          ))}
        </Tag>
      </div>
    </div>
  )
}

export function Component() {
  return <BlurTextAnimation />
}

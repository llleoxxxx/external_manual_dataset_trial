import { AuroraGradientBackground } from "@/registry/magicui/aurora-gradient-background"

export default function AuroraGradientBackgroundDemo() {
  return (
    <AuroraGradientBackground className="h-[500px] w-full rounded-md">
      <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
        <h2 className="text-4xl font-bold text-white">
          Build the Future with AI
        </h2>
        <p className="max-w-md text-lg text-white/70">
          Ship beautiful products faster with intelligent design tools that
          adapt to your workflow.
        </p>
      </div>
    </AuroraGradientBackground>
  )
}

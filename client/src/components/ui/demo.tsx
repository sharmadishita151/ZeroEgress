import { AnimatedNavFramer } from "@/components/ui/navigation-menu";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-vault-950 text-slate-100">
      <AnimatedNavFramer />
      <main className="container mx-auto px-4">
        <div className="h-screen pt-24 flex flex-col items-center justify-center text-center">
          <h1 className="text-4xl font-bold text-center text-white">
            Navigation with Framer Motion
          </h1>
          <p className="text-center text-slate-400 mt-4 max-w-md">
            Scroll down to see the navigation collapse into a compact floating pill. Click the circle to expand it back.
          </p>
        </div>
        <div className="h-[150vh] bg-vault-900/60 border border-vault-800 rounded-2xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-cyan-300">Fluid Physics Navigation</h2>
          <p className="mt-4 text-slate-300">
            This animation is powered by Framer Motion spring physics, adapting seamlessly to scroll velocity and thresholds.
          </p>
        </div>
      </main>
    </div>
  );
}

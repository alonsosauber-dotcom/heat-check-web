import SceneMount from "@/components/three/SceneMount";
import SmoothScroll from "@/components/motion/SmoothScroll";
import Choreography from "@/components/motion/Choreography";
import Cursor from "@/components/ui/Cursor";
import Header from "@/components/sections/Header";
import Hero from "@/components/sections/Hero";
import HowItWorks from "@/components/sections/HowItWorks";
import Layers from "@/components/sections/Layers";
import Versions from "@/components/sections/Versions";
import Zones from "@/components/sections/Zones";
import HowToUse from "@/components/sections/HowToUse";
import TestReady from "@/components/sections/TestReady";
import Shop from "@/components/sections/Shop";
import Social from "@/components/sections/Social";
import Faq from "@/components/sections/Faq";
import Final from "@/components/sections/Final";
import Footer from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <a href="#test" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ice focus:px-4 focus:py-2 focus:text-ink">Saltar al test</a>
      <div className="ambient" aria-hidden="true" />
      <SmoothScroll />
      <SceneMount />
      <Choreography />
      <Cursor />
      <Header />
      <main>
        <Hero />
        <HowToUse />
        <HowItWorks />
        <Layers />
        <Zones />
        <Versions />
        <TestReady />
        <Shop />
        <Social />
        <Faq />
        <Final />
      </main>
      <Footer />
    </>
  );
}

import Hero from "./component/hero/hero";
import Navbar from "./component/navbar/navbar";

export default function Home() {
  return (
    <div className="mx-auto max-w-[934px] px-6">
      <Navbar />
      <main>
        <Hero />
      </main>
    </div>
  );
}

import Contributions from "./component/contributions/contributions";
import Experience from "./component/experience/experience";
import Footer from "./component/footer/footer";
import Hero from "./component/hero/hero";
import Message from "./component/message/message";
import Navbar from "./component/navbar/navbar";
import Projects from "./component/projects/projects";

export default function Home() {
  return (
    <>
      <div className="mx-auto max-w-[1008px] px-6">
        <Navbar />
        <main>
          <Hero />
          <Projects />
          <Contributions />
          <Experience />
          <Message />
        </main>
      </div>
      <Footer />
    </>
  );
}

import Chat from "./chat";

export default function Message() {
  return (
    <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-8 pb-16 sm:pb-20">
      <h2 id="contact-heading" className="text-2xl leading-tight font-semibold sm:text-3xl">
        Let&rsquo;s build something
      </h2>

      <Chat />
    </section>
  );
}

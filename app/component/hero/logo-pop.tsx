import Image from "next/image";

export type Logo = {
  src: string;
  width: number;
  height: number;
  /** Colour of the legs it walks on after a click. The text colour if left out. */
  legs?: string;
  /** Stays on its word when clicked, instead of dropping and walking off. */
  stays?: boolean;
};

/**
 * A window standing on a word. The logo waits below its edge and rises into it when the parent, which needs
 * "group/logo relative inline-block", is hovered or reached by keyboard.
 */
export default function LogoPop({ logo }: { logo: Logo }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute bottom-[calc(100%-4px)] left-1/2 -translate-x-1/2 overflow-hidden"
      style={{ width: logo.width, height: logo.height + 8 }} // Room for the bounce.
    >
      <Image
        src={logo.src}
        alt=""
        width={logo.width}
        height={logo.height}
        className="absolute bottom-0 max-w-none translate-y-full transition-transform duration-200 ease-in group-hover/logo:translate-y-0 group-hover/logo:duration-400 group-hover/logo:ease-[cubic-bezier(0.34,1.5,0.64,1)] group-focus-visible/logo:translate-y-0 motion-reduce:transition-none"
      />
    </span>
  );
}

import FrankieSignature from "./FrankieSignature";

const Title = () => {
  return (
    <div className="text-center cursor-default">
      <h1
        className="text-4xl md:text-6xl font-bold mb-2"
        style={{ fontFamily: "'Noto Serif SC', serif" }}
      >
        蓝色词典
      </h1>
      <h2
        className="inline-flex items-baseline justify-center gap-1.5 md:gap-2 text-2xl md:text-4xl mb-4 text-kleinBlue font-sans leading-none"
        aria-label="Frankie Dictionary"
      >
        <span className="sr-only">Frankie </span>
        <FrankieSignature className="inline-block h-[1.42em] w-auto shrink-0 translate-y-[0.16em]" />
        <span>Dictionary</span>
      </h2>
    </div>
  );
};

export default Title;

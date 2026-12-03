import OceanWave from "./OceanWave";

const Footer = () => {
  return (
    <div className="relative w-full z-10">
      <OceanWave />
      <footer className="w-full bg-kleinBlue text-white text-xs text-center p-2 md:p-4">
        <div className="max-w-7xl mx-auto flex flex-col gap-1 items-center">
          <div>
            <span>Acknowledgement: </span>
            <a href="#" className="text-blue-300">
              上山养大猫
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>© 2023 蓝色词典 Blue Dictionary®</span>
            <a
              href="https://github.com/SonghaiFan"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-white underline-offset-2 hover:underline"
            >
              <span>songhai fan/范松海</span>
              <span
                aria-hidden="true"
                style={{
                  display: "block",
                  width: 58,
                  height: 20,
                  backgroundColor: "currentColor",
                  mask: "url(/frankie-signature.svg) center / contain no-repeat",
                  WebkitMask: "url(/frankie-signature.svg) center / contain no-repeat",
                }}
              />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Footer;

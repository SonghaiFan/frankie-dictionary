export default function MiniBlueCard({
  term,
  termEn,
  definition,
  definitionEn,
  attribution,
  badge,
  compact = false,
}) {
  const firstLetter =
    termEn && termEn.trim().length > 0 ? termEn.trim().charAt(0).toUpperCase() : "B";
  const rotation =
    termEn && termEn.trim().length > 0 ? (termEn.trim().charCodeAt(0) % 21) - 10 : -4;

  return (
    <div
      className={`relative overflow-hidden rounded-lg bg-kleinBlue text-white shadow-md ${
        compact ? "p-4" : "p-5"
      }`}
    >
      {badge && (
        <span className="absolute right-3 top-3 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] text-white/90">
          {badge}
        </span>
      )}
      <div className="space-y-1.5 pr-16">
        <div
          className={`${
            compact ? "text-2xl" : "text-3xl"
          } font-light leading-tight noto-serif-sc-regular`}
        >
          {term || "未命名词语"}
        </div>
        {termEn && (
          <div className="text-sm tracking-wider text-white/80 noto-serif-sc-regular">
            {termEn}
          </div>
        )}
      </div>

      <div className={`${compact ? "my-4" : "my-5"} space-y-2`}>
        <p className="text-base font-light leading-relaxed noto-serif-sc-regular break-words">
          释义：{definition || "在这里写下你的另一种解释…"}
        </p>
        {definitionEn && (
          <p className="text-xs leading-relaxed text-white/85 homemade-apple-regular break-words">
            Paraphrase: {definitionEn}
          </p>
        )}
      </div>

      <div className="flex items-end justify-between pt-1">
        <span
          aria-hidden="true"
          className="select-none text-4xl font-bold leading-none text-white/25 homemade-apple-regular"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          {firstLetter}
        </span>
        <span className="text-xs font-light text-white/80">
          - {attribution || "匿名"}
        </span>
      </div>
    </div>
  );
}

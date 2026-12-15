import { useEffect, useState } from "react";
import { HiOutlineRefresh, HiOutlineSparkles } from "react-icons/hi";
import MiniBlueCard from "./MiniBlueCard";

const EMPTY_ENTRY = {
  term: "",
  term_en: "",
  definition: "",
  definition_en: "",
  attribution: "",
};

const QUICK_INSPIRATIONS = ["已读", "凌晨三点", "雨伞", "草稿箱", "便利店", "耳机"];

const inputClass =
  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-kleinBlue focus:outline-none focus:ring-1 focus:ring-kleinBlue";
const primaryButton =
  "rounded-md bg-kleinBlue px-4 py-2 text-sm text-white hover:bg-blue-900 disabled:opacity-50 transition-colors";
const quietButton =
  "rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:border-kleinBlue hover:text-kleinBlue disabled:opacity-50 transition-colors";

export default function AiTermStudio({
  community,
  builtInTerms,
  onOpenWord,
  goToAccount,
  goToCreated,
}) {
  const defaultAttribution = community.profile?.display_name || "蓝色词典 AI";
  const [prompt, setPrompt] = useState("");
  const [fields, setFields] = useState({ ...EMPTY_ENTRY, attribution: defaultAttribution });
  const [source, setSource] = useState("manual");
  const [aiStatus, setAiStatus] = useState({ checked: false, configured: true, provider: null });
  const [generating, setGenerating] = useState(false);
  const [savingMode, setSavingMode] = useState(null); // "draft" | "publish" | null
  const [previousDefinitions, setPreviousDefinitions] = useState([]);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (community.profile?.display_name && (!fields.attribution || fields.attribution === "蓝色词典 AI")) {
      setFields((prev) => ({ ...prev, attribution: community.profile.display_name }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [community.profile?.display_name]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/generate-term")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setAiStatus({ checked: true, configured: Boolean(data.configured), provider: data.provider });
        }
      })
      .catch(() => {
        if (!cancelled) setAiStatus({ checked: true, configured: false, provider: null });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setField = (key) => (e) => {
    setFields((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const generateWithAi = async ({ mode = "prompt", customPrompt = null, keepHistory = false } = {}) => {
    const queryText = customPrompt !== null ? customPrompt : prompt;
    if (mode === "prompt" && !queryText.trim()) {
      setNotice({ ok: false, text: "请输入一个词语、情绪或主题，或者直接点击「随机灵感」。" });
      return;
    }

    setGenerating(true);
    setNotice(null);

    try {
      const response = await fetch("/api/ai/generate-term", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: mode === "random" ? "" : queryText.trim(),
          mode,
          previousDefinitions: keepHistory ? previousDefinitions : [],
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || "AI 生成失败，请稍后重试。");
      }

      setFields((prev) => ({
        term: payload.term || "",
        term_en: payload.term_en || "",
        definition: payload.definition || "",
        definition_en: payload.definition_en || "",
        attribution: prev.attribution?.trim() || defaultAttribution,
      }));
      setSource("ai");
      setPreviousDefinitions((prev) =>
        payload.definition ? [...new Set([...prev, payload.definition])].slice(-5) : prev
      );
      if (mode === "random" && payload.term) {
        setPrompt(payload.term);
      }
      setNotice({
        ok: true,
        text: "AI 已按蓝色词典品味生成词条，你可以微调文字、保存为草稿或直接提交社区审核。",
      });
    } catch (error) {
      setNotice({ ok: false, text: error.message || "AI 生成失败，请重试。" });
    } finally {
      setGenerating(false);
    }
  };

  const validateFields = () => {
    if (!fields.term.trim() || !fields.definition.trim() || !fields.attribution.trim()) {
      setNotice({ ok: false, text: "请先填写词语、释义与署名。" });
      return false;
    }
    return true;
  };

  const handleSaveDraft = async () => {
    if (!validateFields()) return;
    if (!community.user) {
      setNotice({ ok: false, text: "保存词条前请先登录账号。" });
      return;
    }
    setSavingMode("draft");
    setNotice(null);
    try {
      const result = await community.saveDraft(fields, { source });
      setNotice({
        ok: true,
        text:
          result?.storage === "local"
            ? "已保存为个人草稿，可在「设置 → 我制作的词条」随时查看并选择发布。"
            : "已保存为草稿（仅自己可见），可在「设置 → 我制作的词条」随时编辑或选择发布。",
        showGoToCreated: true,
      });
      setFields({ ...EMPTY_ENTRY, attribution: fields.attribution });
      setSource("manual");
      setPreviousDefinitions([]);
    } catch (error) {
      setNotice({ ok: false, text: error.message });
    } finally {
      setSavingMode(null);
    }
  };

  const handlePublishSubmit = async (e) => {
    e.preventDefault();
    if (!validateFields()) return;
    if (!community.user) {
      setNotice({ ok: false, text: "发布投稿前请先登录账号。" });
      return;
    }
    setSavingMode("publish");
    setNotice(null);
    try {
      await community.submit(fields, { source });
      setNotice({
        ok: true,
        text: "已提交社区审核，管理员通过后会公开出现在蓝色词典。",
        showGoToCreated: true,
      });
      setFields({ ...EMPTY_ENTRY, attribution: fields.attribution });
      setSource("manual");
      setPreviousDefinitions([]);
    } catch (error) {
      setNotice({ ok: false, text: error.message });
    } finally {
      setSavingMode(null);
    }
  };

  const existsInBuiltIn = Boolean(fields.term.trim() && builtInTerms?.has(fields.term.trim()));
  const hasPreviewContent = Boolean(fields.term.trim() || fields.definition.trim());

  return (
    <div className="space-y-4">
      {/* AI Inspiration Generator */}
      <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-medium text-kleinBlue">
              <HiOutlineSparkles className="shrink-0" size={16} aria-hidden="true" />
              <span>AI 灵感制作词条</span>
            </h3>
            <p className="mt-0.5 text-xs text-gray-600">
              提炼自蓝色词典 149 条内置词条的编辑品味——输入一个词、情绪或日常瞬间，让 AI 给出另一种克莱因蓝解释。
            </p>
          </div>
          {aiStatus.checked && !aiStatus.configured && (
            <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">
              未配置 API Key
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            maxLength={200}
            className={`${inputClass} bg-white`}
            placeholder="输入词语、情绪或场景，如：加班、已读、雨天、凌晨三点…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                generateWithAi({ mode: "prompt" });
              }
            }}
          />
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              className={primaryButton}
              disabled={generating || Boolean(savingMode)}
              onClick={() => generateWithAi({ mode: "prompt" })}
            >
              {generating ? "生成中…" : "AI 生成"}
            </button>
            <button
              type="button"
              className={`${quietButton} bg-white`}
              disabled={generating || Boolean(savingMode)}
              onClick={() => generateWithAi({ mode: "random" })}
            >
              随机灵感
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-gray-500">试试：</span>
          {QUICK_INSPIRATIONS.map((word) => (
            <button
              key={word}
              type="button"
              disabled={generating}
              onClick={() => {
                setPrompt(word);
                generateWithAi({ mode: "prompt", customPrompt: word });
              }}
              className="rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-gray-700 hover:border-kleinBlue hover:text-kleinBlue disabled:opacity-50"
            >
              {word}
            </button>
          ))}
        </div>
      </div>

      {/* Live Mini Blue Card Preview */}
      {hasPreviewContent && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>卡片预览</span>
            <div className="flex items-center gap-2">
              {source === "ai" && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() =>
                    generateWithAi({
                      mode: prompt.trim() ? "prompt" : "random",
                      keepHistory: true,
                    })
                  }
                  className="inline-flex items-center gap-1 text-kleinBlue hover:underline disabled:opacity-50"
                >
                  <HiOutlineRefresh size={14} aria-hidden="true" />
                  <span>换一种释义</span>
                </button>
              )}
              {onOpenWord && fields.term.trim() && fields.definition.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenWord({
                      key: `preview:${Date.now()}`,
                      draftPreview: true,
                      中文: fields.term.trim(),
                      英文: fields.term_en.trim(),
                      释义: fields.definition.trim(),
                      英文释义: fields.definition_en.trim(),
                      出处: fields.attribution.trim() || defaultAttribution,
                    })
                  }
                  className="text-kleinBlue hover:underline"
                >
                  放大预览
                </button>
              )}
            </div>
          </div>
          <MiniBlueCard
            term={fields.term}
            termEn={fields.term_en}
            definition={fields.definition}
            definitionEn={fields.definition_en}
            attribution={fields.attribution || defaultAttribution}
            badge={source === "ai" ? "AI 制作" : "手动创作"}
            compact
          />
        </div>
      )}

      {/* Editable Entry Form */}
      <form className="space-y-3" onSubmit={handlePublishSubmit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm text-gray-700">
            <span>词语 *</span>
            <input
              className={inputClass}
              required
              maxLength={40}
              placeholder="例如：草稿箱"
              value={fields.term}
              onChange={setField("term")}
            />
          </label>
          <label className="space-y-1 text-sm text-gray-700">
            <span>英文</span>
            <input
              className={inputClass}
              maxLength={80}
              placeholder="例如：Drafts"
              value={fields.term_en}
              onChange={setField("term_en")}
            />
          </label>
        </div>

        {existsInBuiltIn && (
          <p className="text-xs text-gray-500">
            词典里已有「{fields.term.trim()}」，你的释义审核通过后会作为另一种解释并存。
          </p>
        )}

        <label className="block space-y-1 text-sm text-gray-700">
          <span>释义 *</span>
          <textarea
            className={inputClass}
            required
            maxLength={200}
            rows={2}
            placeholder="给这个日常的词，另一种解释…"
            value={fields.definition}
            onChange={setField("definition")}
          />
        </label>

        <label className="block space-y-1 text-sm text-gray-700">
          <span>英文释义</span>
          <textarea
            className={inputClass}
            maxLength={300}
            rows={2}
            placeholder="Optional English paraphrase"
            value={fields.definition_en}
            onChange={setField("definition_en")}
          />
        </label>

        <label className="block space-y-1 text-sm text-gray-700">
          <span>署名 *</span>
          <input
            className={inputClass}
            required
            maxLength={40}
            value={fields.attribution}
            onChange={setField("attribution")}
          />
        </label>

        {community.enabled ? (
          community.user ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                className={quietButton}
                disabled={generating || Boolean(savingMode)}
                onClick={handleSaveDraft}
              >
                {savingMode === "draft" ? "保存中…" : "保存为草稿"}
              </button>
              <button
                type="submit"
                className={primaryButton}
                disabled={generating || Boolean(savingMode)}
              >
                {savingMode === "publish" ? "提交中…" : "发布到社区（提交审核）"}
              </button>
              <span className="text-xs text-gray-500">
                发布后将进入管理员审核队列，通过后公开展示。
              </span>
            </div>
          ) : (
            <p className="rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-600">
              你可以先用 AI 生成并预览词条；
              <button
                type="button"
                className="mx-1 text-kleinBlue underline"
                onClick={goToAccount}
              >
                登录或注册
              </button>
              后即可保存为个人词条或提交社区发布。
            </p>
          )
        ) : (
          <p className="text-xs text-gray-500">
            当前未启用云端社区服务；你可以自由使用 AI 生成并点击上方「放大预览」导出蓝色卡片图片。
          </p>
        )}

        {notice && (
          <div
            role="status"
            className={`flex flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2 text-sm ${
              notice.ok ? "bg-blue-50 text-kleinBlue" : "bg-red-50 text-red-600"
            }`}
          >
            <span>{notice.text}</span>
            {notice.showGoToCreated && goToCreated && (
              <button
                type="button"
                onClick={goToCreated}
                className="shrink-0 text-xs font-medium underline underline-offset-2"
              >
                前往「设置 → 我制作的词条」→
              </button>
            )}
          </div>
        )}
      </form>
    </div>
  );
}

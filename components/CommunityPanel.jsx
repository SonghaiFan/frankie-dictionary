import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { IoClose } from "react-icons/io5";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { HiOutlineCog, HiOutlineExternalLink, HiOutlineSparkles } from "react-icons/hi";
import { toWord } from "@/hooks/useCommunity";
import AiTermStudio from "./AiTermStudio";
import MiniBlueCard from "./MiniBlueCard";

const STATUS = {
  draft: { label: "草稿", className: "bg-slate-100 text-slate-700" },
  pending_review: { label: "待审核", className: "bg-amber-100 text-amber-800" },
  published: { label: "已公开", className: "bg-blue-100 text-kleinBlue" },
  rejected: { label: "已退回", className: "bg-red-100 text-red-700" },
  withdrawn: { label: "已撤回", className: "bg-gray-100 text-gray-600" },
};

const EMPTY_ENTRY = { term: "", term_en: "", definition: "", definition_en: "", attribution: "" };

const inputClass =
  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-kleinBlue focus:outline-none focus:ring-1 focus:ring-kleinBlue";
const primaryButton =
  "rounded-md bg-kleinBlue px-4 py-2 text-sm text-white hover:bg-blue-900 disabled:opacity-50 transition-colors";
const quietButton =
  "rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:border-kleinBlue hover:text-kleinBlue disabled:opacity-50 transition-colors";

function useAction() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const perform = useCallback(async (fn, success) => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await fn();
      if (success) {
        setMessage({
          ok: true,
          text: typeof success === "function" ? success(result) : success,
        });
      }
      return true;
    } catch (error) {
      setMessage({ ok: false, text: error.message });
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, message, setMessage, perform };
}

function Notice({ message }) {
  if (!message) return null;
  return (
    <p
      role="status"
      className={`rounded-md px-3 py-2 text-sm ${
        message.ok ? "bg-blue-50 text-kleinBlue" : "bg-red-50 text-red-600"
      }`}
    >
      {message.text}
    </p>
  );
}

function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.pending_review;
  return (
    <span className={`shrink-0 rounded px-2 py-0.5 text-xs ${s.className}`}>{s.label}</span>
  );
}

function SourceBadge({ source }) {
  if (source !== "ai") return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] text-kleinBlue">
      <HiOutlineSparkles size={11} aria-hidden="true" />
      <span>AI 制作</span>
    </span>
  );
}

function EntrySummary({ entry }) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-lg noto-serif-sc-regular">{entry.term}</span>
        {entry.term_en && <span className="text-sm text-gray-500">{entry.term_en}</span>}
        <SourceBadge source={entry.source} />
      </div>
      <p className="text-sm text-gray-800 break-words">释义：{entry.definition}</p>
      {entry.definition_en && (
        <p className="text-xs text-gray-500 break-words">{entry.definition_en}</p>
      )}
      <p className="mt-1 text-xs text-gray-500">— {entry.attribution}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------

function DeleteAccountSection({ busy, onDelete }) {
  const [confirmation, setConfirmation] = useState("");

  return (
    <form
      className="space-y-2 border-t border-gray-200 pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && confirmation === "DELETE") onDelete();
      }}
    >
      <h3 className="font-medium">注销账号</h3>
      <p className="text-sm text-gray-600">
        注销后，你在所有 Frankie 应用中的账号数据都会被永久删除。此操作无法撤销。
      </p>
      <label className="block text-sm text-gray-700" htmlFor="delete-confirmation">
        输入 DELETE 确认注销
      </label>
      <div className="flex gap-2">
        <input
          id="delete-confirmation"
          className={inputClass}
          autoComplete="off"
          spellCheck={false}
          required
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
        />
        <button
          className={`${quietButton} shrink-0 text-red-600 hover:!border-red-500 hover:!text-red-600`}
          disabled={busy || confirmation !== "DELETE"}
        >
          注销账号
        </button>
      </div>
    </form>
  );
}

function AccountSection({ community, recoveryAction, onCancelRecovery }) {
  const { busy, message, perform } = useAction();
  const [mode, setMode] = useState("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const minPasswordLength = community.isFrankieOneMode ? 8 : 6;
  const accountNote = community.isFrankieOneMode ? (
    <p className="text-xs text-gray-500">Frankie One 统一账号</p>
  ) : null;

  useEffect(() => {
    setDisplayName(community.profile?.display_name ?? "");
  }, [community.profile?.display_name]);

  useEffect(() => {
    setPassword("");
  }, [community.user?.id, community.recovering]);

  if (community.recovering) {
    return (
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || recoveryAction.busy) return;
          recoveryAction.setMessage(null);
          const ok = await perform(() => community.updatePassword(password), "密码已更新。");
          if (ok) setPassword("");
        }}
      >
        <h3 className="font-medium">设置新密码</h3>
        {accountNote}
        <input
          className={inputClass}
          type="password"
          autoComplete="new-password"
          minLength={minPasswordLength}
          required
          placeholder={`新密码（至少 ${minPasswordLength} 位）`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex gap-2">
          <button className={primaryButton} disabled={busy || recoveryAction.busy}>
            保存新密码
          </button>
          <button
            type="button"
            className={quietButton}
            disabled={busy || recoveryAction.busy}
            onClick={onCancelRecovery}
          >
            取消
          </button>
        </div>
        <Notice message={recoveryAction.message || message} />
      </form>
    );
  }

  if (community.user) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-gray-600">
            已登录：<span className="text-gray-900">{community.user.email}</span>
            {community.isAdmin && (
              <span className="ml-2 rounded bg-kleinBlue px-2 py-0.5 text-xs text-white">
                管理员
              </span>
            )}
          </p>
          {community.isAdmin && (
            <Link
              href="/manage"
              className="inline-flex items-center gap-1 text-xs font-medium text-kleinBlue hover:underline"
            >
              <span>打开 /manage 审核后台</span>
              <HiOutlineExternalLink size={13} aria-hidden="true" />
            </Link>
          )}
        </div>
        {accountNote}
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            perform(() => community.updateDisplayName(displayName.trim()), "昵称已保存。");
          }}
        >
          <label className="block text-sm text-gray-700" htmlFor="display-name">
            昵称（制作词条默认署名）
          </label>
          <div className="flex gap-2">
            <input
              id="display-name"
              className={inputClass}
              maxLength={40}
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <button className={primaryButton} disabled={busy || !displayName.trim()}>
              保存
            </button>
          </div>
        </form>
        <button className={quietButton} disabled={busy} onClick={() => perform(community.signOut)}>
          退出登录
        </button>
        {community.deleteAccount && (
          <DeleteAccountSection
            key={community.user.id}
            busy={busy}
            onDelete={() => perform(community.deleteAccount, "账号已注销。")}
          />
        )}
        <Notice message={message} />
      </div>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    if (mode === "signIn") perform(() => community.signIn(email, password));
    else if (mode === "signUp")
      perform(
        () => community.signUp(email, password, displayName.trim()),
        (r) =>
          r.needsConfirmation ? "注册成功。请查收确认邮件，点击链接后再登录。" : "注册成功。"
      );
    else
      perform(
        () => community.resetPassword(email),
        "如果该邮箱已注册，重置链接已发送。"
      );
  };

  return (
    <form className="space-y-3" onSubmit={submit}>
      <div className="flex gap-4 text-sm">
        {[
          ["signIn", "登录"],
          ["signUp", "注册"],
          ["reset", "忘记密码"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            className={
              mode === value ? "text-kleinBlue underline underline-offset-4" : "text-gray-500"
            }
          >
            {label}
          </button>
        ))}
      </div>
      {accountNote}
      {mode === "signUp" && (
        <input
          className={inputClass}
          maxLength={40}
          required
          placeholder="昵称"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      )}
      <input
        className={inputClass}
        type="email"
        autoComplete="email"
        required
        placeholder="邮箱"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {mode !== "reset" && (
        <input
          className={inputClass}
          type="password"
          required
          minLength={mode === "signUp" ? minPasswordLength : undefined}
          placeholder={mode === "signUp" ? `密码（至少 ${minPasswordLength} 位）` : "密码"}
          autoComplete={mode === "signUp" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      )}
      <button className={primaryButton} disabled={busy}>
        {mode === "signIn" ? "登录" : mode === "signUp" ? "注册" : "发送重置链接"}
      </button>
      <Notice message={message} />
    </form>
  );
}

function EntryForm({
  initial,
  builtInTerms,
  submitLabel,
  secondaryLabel,
  onSubmit,
  onSecondarySubmit,
  onCancel,
}) {
  const { busy, message, perform } = useAction();
  const [fields, setFields] = useState(initial);
  const set = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));
  const existsInBuiltIn = builtInTerms.has(fields.term.trim());

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await perform(() => onSubmit(fields), "已保存。");
        if (ok && !initial.term) setFields((f) => ({ ...EMPTY_ENTRY, attribution: f.attribution }));
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm text-gray-700">
          <span>词语 *</span>
          <input
            className={inputClass}
            required
            maxLength={40}
            value={fields.term}
            onChange={set("term")}
          />
        </label>
        <label className="space-y-1 text-sm text-gray-700">
          <span>英文</span>
          <input
            className={inputClass}
            maxLength={80}
            value={fields.term_en}
            onChange={set("term_en")}
          />
        </label>
      </div>
      {existsInBuiltIn && (
        <p className="text-xs text-gray-500">
          词典里已有「{fields.term.trim()}」，你的释义会作为另一种解释出现。
        </p>
      )}
      <label className="block space-y-1 text-sm text-gray-700">
        <span>释义 *</span>
        <textarea
          className={inputClass}
          required
          maxLength={200}
          rows={2}
          value={fields.definition}
          onChange={set("definition")}
        />
      </label>
      <label className="block space-y-1 text-sm text-gray-700">
        <span>英文释义</span>
        <textarea
          className={inputClass}
          maxLength={300}
          rows={2}
          value={fields.definition_en}
          onChange={set("definition_en")}
        />
      </label>
      <label className="block space-y-1 text-sm text-gray-700">
        <span>署名 *</span>
        <input
          className={inputClass}
          required
          maxLength={40}
          value={fields.attribution}
          onChange={set("attribution")}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button className={primaryButton} disabled={busy}>
          {submitLabel}
        </button>
        {onSecondarySubmit && secondaryLabel && (
          <button
            type="button"
            className={quietButton}
            disabled={busy}
            onClick={() => perform(() => onSecondarySubmit(fields), "已提交管理员审核。")}
          >
            {secondaryLabel}
          </button>
        )}
        {onCancel && (
          <button type="button" className={quietButton} onClick={onCancel}>
            取消
          </button>
        )}
      </div>
      <Notice message={message} />
    </form>
  );
}

function LikedTermsSection({ likes, onOpenWord }) {
  const likedWords = likes?.likedWords ?? [];

  if (likedWords.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-200 px-4 py-8 text-center">
        <p className="text-sm text-gray-600">还没有点赞过的词条。</p>
        <p className="mt-1 text-xs text-gray-400">
          打开任意蓝色卡片点击红心，或在社区词条列表中点赞，收藏的词条都会出现在这里。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>共点赞 {likedWords.length} 个词条</span>
        <span>{likes?.synced ? "已云端同步" : "保存在当前浏览器"}</span>
      </div>
      {likedWords.map((word) => (
        <div
          key={word.key || `${word.community ? "c" : "b"}:${word.id || word.中文}`}
          className="flex items-start justify-between gap-3 rounded-md border border-gray-200 p-3"
        >
          <button
            type="button"
            className="min-w-0 flex-1 text-left"
            onClick={() => onOpenWord(word)}
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-lg noto-serif-sc-regular">{word.中文}</span>
              {word.英文 && <span className="text-sm text-gray-500">{word.英文}</span>}
              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-500">
                {word.community ? "社区词条" : "内置词条"}
              </span>
            </div>
            <p className="text-sm text-gray-800 break-words">释义：{word.释义}</p>
            {word.英文释义 && (
              <p className="text-xs text-gray-500 break-words">{word.英文释义}</p>
            )}
            {word.出处 && <p className="mt-1 text-xs text-gray-500">— {word.出处}</p>}
          </button>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <button type="button" className={quietButton} onClick={() => onOpenWord(word)}>
              查看卡片
            </button>
            <button
              type="button"
              onClick={() => likes.removeLike(word)}
              className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600"
            >
              <FaHeart size={11} className="text-red-500" aria-hidden="true" />
              <span>取消点赞</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function CreatedTermsSection({
  community,
  builtInTerms,
  onOpenWord,
  goToAccount,
  goToCreate,
}) {
  const { busy, message, perform } = useAction();
  const [editingId, setEditingId] = useState(null);

  if (!community.user) {
    return (
      <div className="rounded-lg border border-dashed border-gray-200 px-4 py-8 text-center">
        <p className="text-sm text-gray-600">
          <button
            type="button"
            className="mr-1 text-kleinBlue underline"
            onClick={goToAccount}
          >
            登录或注册
          </button>
          后即可查看和管理你制作的词条，并选择发布到社区。
        </p>
      </div>
    );
  }

  if (community.mine.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-200 px-4 py-8 text-center space-y-2">
        <p className="text-sm text-gray-600">你还没有制作过词条。</p>
        <button type="button" className={primaryButton} onClick={goToCreate}>
          去制作第一个词条
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
        <span>共制作 {community.mine.length} 条词条（选择发布后将进入管理员审核）</span>
        <button type="button" className="text-kleinBlue hover:underline" onClick={goToCreate}>
          + 制作新词条
        </button>
      </div>
      <Notice message={message} />
      {community.mine.map((entry) =>
        editingId === entry.id ? (
          <div key={entry.id} className="rounded-md border border-kleinBlue p-3">
            <EntryForm
              initial={{
                term: entry.term,
                term_en: entry.term_en,
                definition: entry.definition,
                definition_en: entry.definition_en,
                attribution: entry.attribution,
              }}
              builtInTerms={builtInTerms}
              submitLabel={entry.status === "draft" ? "保存草稿" : "保存并提交审核"}
              secondaryLabel={entry.status === "draft" ? "保存并发布（提交审核）" : undefined}
              onSubmit={async (fields) => {
                if (entry.status === "draft") {
                  await community.updateDraft(entry, fields);
                } else {
                  await community.resubmit(entry.id, fields);
                }
                setEditingId(null);
              }}
              onSecondarySubmit={
                entry.status === "draft"
                  ? async (fields) => {
                      await community.publishEntry(entry, fields);
                      setEditingId(null);
                    }
                  : undefined
              }
              onCancel={() => setEditingId(null)}
            />
          </div>
        ) : (
          <div key={entry.id} className="space-y-2 rounded-md border border-gray-200 p-3">
            <div className="flex items-start justify-between gap-3">
              <EntrySummary entry={entry} />
              <StatusBadge status={entry.status} />
            </div>

            {entry.status === "draft" && (
              <p className="text-xs text-gray-500">
                当前仅自己可见。点击「选择发布」后将提交给管理员审核，审核通过后公开至社区词典。
              </p>
            )}
            {entry.status === "pending_review" && (
              <p className="text-xs text-amber-700">
                正在等待管理员审核，通过后会对所有访客公开。
              </p>
            )}
            {entry.status === "rejected" && (
              <p className="rounded bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                审核未通过{entry.rejection_reason ? `：${entry.rejection_reason}` : "，可修改后重新发布。"}
              </p>
            )}
            {entry.status === "published" && (
              <p className="text-xs text-gray-500">
                已公开展示。修改已公开的词条会使其暂时下线，重新审核后再公开。
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-0.5">
              {(entry.status === "draft" ||
                entry.status === "rejected" ||
                entry.status === "withdrawn") && (
                <button
                  type="button"
                  className={primaryButton}
                  disabled={busy}
                  onClick={() =>
                    perform(
                      () => community.publishEntry(entry),
                      `「${entry.term}」已提交发布，等待管理员审核通过后公开。`
                    )
                  }
                >
                  {entry.status === "draft" ? "选择发布" : "重新发布（提交审核）"}
                </button>
              )}
              <button
                type="button"
                className={quietButton}
                onClick={() => onOpenWord(toWord(entry))}
              >
                查看卡片
              </button>
              <button
                type="button"
                className={quietButton}
                disabled={busy}
                onClick={() => setEditingId(entry.id)}
              >
                {entry.status === "draft" || entry.status === "pending_review"
                  ? "编辑"
                  : "修改并提交审核"}
              </button>
              {(entry.status === "pending_review" || entry.status === "published") && (
                <button
                  type="button"
                  className={quietButton}
                  disabled={busy}
                  onClick={() => perform(() => community.withdraw(entry.id), "已撤回。")}
                >
                  撤回
                </button>
              )}
              <button
                type="button"
                className={`${quietButton} hover:!border-red-500 hover:!text-red-600`}
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`删除「${entry.term}」？此操作无法撤销。`))
                    perform(() => community.remove(entry.id), "已删除。");
                }}
              >
                删除
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}

function SettingsTab({
  community,
  likes,
  builtInTerms,
  onOpenWord,
  goToCreate,
  section,
  setSection,
  recoveryAction,
  onCancelRecovery,
}) {
  const activeSection = community.recovering ? "account" : section;
  const subTabs = [
    ["liked", `我点赞的 (${likes?.likedWords?.length || 0})`],
    ...(community.enabled ? [["created", `我制作的 (${community.mine.length || 0})`]] : []),
    ...(community.enabled ? [["account", community.user ? "账号设置" : "登录 / 注册"]] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 rounded-lg bg-gray-100 p-1 text-xs sm:text-sm">
        {subTabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            disabled={community.recovering && value !== "account"}
            onClick={() => setSection(value)}
            className={`flex-1 rounded-md px-3 py-1.5 font-medium transition-colors ${
              activeSection === value
                ? "bg-white text-kleinBlue shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeSection === "liked" && (
        <LikedTermsSection likes={likes} onOpenWord={onOpenWord} />
      )}
      {activeSection === "created" && community.enabled && (
        <CreatedTermsSection
          community={community}
          builtInTerms={builtInTerms}
          onOpenWord={onOpenWord}
          goToAccount={() => setSection("account")}
          goToCreate={goToCreate}
        />
      )}
      {activeSection === "account" && community.enabled && (
        <AccountSection
          community={community}
          recoveryAction={recoveryAction}
          onCancelRecovery={onCancelRecovery}
        />
      )}
    </div>
  );
}

function ReviewTab({ community, builtInTerms }) {
  const { busy, message, perform } = useAction();
  const [reasons, setReasons] = useState({});
  const [previewId, setPreviewId] = useState(null);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-blue-50/70 px-3 py-2 text-xs text-kleinBlue">
        <span>待审核投稿需由管理员批准后才会公开。</span>
        <Link
          href="/manage"
          className="inline-flex items-center gap-1 font-medium underline underline-offset-2"
        >
          <span>进入 /manage 管理后台</span>
          <HiOutlineExternalLink size={13} aria-hidden="true" />
        </Link>
      </div>
      <Notice message={message} />
      {community.queue.length === 0 && (
        <p className="py-4 text-center text-sm text-gray-500">当前没有待审核的投稿。</p>
      )}
      {community.queue.map((entry) => (
        <div key={entry.id} className="space-y-2.5 rounded-md border border-gray-200 p-3">
          <div className="flex items-start justify-between gap-2">
            <EntrySummary entry={entry} />
            <button
              type="button"
              className="shrink-0 text-xs text-kleinBlue hover:underline"
              onClick={() => setPreviewId(previewId === entry.id ? null : entry.id)}
            >
              {previewId === entry.id ? "收起卡片" : "卡片预览"}
            </button>
          </div>
          {builtInTerms?.has(entry.term) && (
            <p className="text-xs text-amber-700">
              提示：内置词典已有「{entry.term}」，批准后将作为补充释义出现。
            </p>
          )}
          {previewId === entry.id && (
            <MiniBlueCard
              term={entry.term}
              termEn={entry.term_en}
              definition={entry.definition}
              definitionEn={entry.definition_en}
              attribution={entry.attribution}
              badge="待审核预览"
              compact
            />
          )}
          <p className="text-xs text-gray-500">
            投稿人：{entry.owner?.display_name || "未设置昵称"} ·{" "}
            {entry.submitted_at ? new Date(entry.submitted_at).toLocaleString() : ""}
          </p>
          <textarea
            className={inputClass}
            rows={1}
            maxLength={500}
            placeholder="退回备注 / 原因（可选，作者可在「设置 → 我制作的词条」查看）"
            value={reasons[entry.id] ?? ""}
            onChange={(e) => setReasons((r) => ({ ...r, [entry.id]: e.target.value }))}
          />
          <div className="flex gap-2">
            <button
              type="button"
              className={primaryButton}
              disabled={busy}
              onClick={() =>
                perform(
                  () => community.review(entry.id, "approve"),
                  `已批准并公开「${entry.term}」。`
                )
              }
            >
              批准并公开
            </button>
            <button
              type="button"
              className={quietButton}
              disabled={busy}
              onClick={() =>
                perform(
                  () => community.review(entry.id, "reject", reasons[entry.id]),
                  `已退回「${entry.term}」。`
                )
              }
            >
              退回
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function CommunityTab({ community, likes, onOpenWord, goToCreate }) {
  const { busy, message, perform } = useAction();
  if (community.published.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-200 px-4 py-8 text-center space-y-2">
        <p className="text-sm text-gray-600">社区还没有公开的词条。成为第一个创作的人吧。</p>
        <button type="button" className={primaryButton} onClick={goToCreate}>
          去制作词条
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      <Notice message={message} />
      {community.published.map((entry) => {
        const word = toWord(entry);
        const liked = likes?.isWordLiked?.(word);
        return (
          <div
            key={entry.id}
            className="flex items-start justify-between gap-3 rounded-md border border-gray-200 p-3"
          >
            <button
              type="button"
              className="min-w-0 flex-1 text-left"
              onClick={() => onOpenWord(word)}
            >
              <EntrySummary entry={entry} />
            </button>
            <div className="flex shrink-0 items-center gap-2">
              {likes && (
                <button
                  type="button"
                  aria-label={liked ? `取消点赞 ${entry.term}` : `点赞 ${entry.term}`}
                  onClick={() => likes.toggleLike(word)}
                  className="rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-red-500 transition-colors"
                >
                  {liked ? (
                    <FaHeart size={16} className="text-red-500" />
                  ) : (
                    <FaRegHeart size={16} />
                  )}
                </button>
              )}
              {community.isAdmin && (
                <button
                  type="button"
                  className={quietButton}
                  disabled={busy}
                  onClick={() => {
                    const reason = window.prompt(`下线「${entry.term}」的原因（可选）：`, "");
                    if (reason !== null) {
                      perform(
                        () => community.review(entry.id, "reject", reason),
                        "已下线并退回给作者。"
                      );
                    }
                  }}
                >
                  下线
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------

export default function CommunityPanel({
  open,
  initialTab = "community",
  initialSettingsSection = "liked",
  onClose,
  community,
  likes,
  builtInTerms,
  onOpenWord,
}) {
  const [selectedTab, setTab] = useState(initialTab);
  const [settingsSection, setSettingsSection] = useState(initialSettingsSection);

  useEffect(() => {
    if (open) {
      setTab(community.enabled ? initialTab : initialTab === "settings" ? "settings" : "create");
      if (initialSettingsSection) setSettingsSection(initialSettingsSection);
    }
  }, [open, initialTab, initialSettingsSection, community.enabled]);

  const tab = community.recovering
    ? "settings"
    : selectedTab === "review" && !community.isAdmin
      ? "community"
      : !community.enabled && (selectedTab === "community" || selectedTab === "review")
        ? "create"
        : selectedTab;

  const recoveryAction = useAction();
  const { busy: cancellingRecovery, perform: performRecovery } = recoveryAction;
  const { recovering, cancelPasswordRecovery, authWorking } = community;

  const closePanel = useCallback(async () => {
    if (recovering) {
      if (cancellingRecovery || authWorking) return;
      if (!(await performRecovery(cancelPasswordRecovery))) return;
    }
    onClose();
  }, [
    recovering,
    cancellingRecovery,
    authWorking,
    performRecovery,
    cancelPasswordRecovery,
    onClose,
  ]);

  useEffect(() => {
    if (recovering) {
      setTab("settings");
      setSettingsSection("account");
    }
  }, [recovering]);

  useEffect(() => {
    if (!open) return;
    community.refresh();
    likes?.refreshLikes?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") closePanel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closePanel]);

  if (!open) return null;

  const tabs = community.enabled
    ? [
        ["community", `社区词条 ${community.published.length || ""}`],
        ["create", "AI 制作词条"],
        ["settings", "设置"],
        ...(community.isAdmin ? [["review", `审核 ${community.queue.length || ""}`]] : []),
      ]
    : [
        ["create", "AI 制作词条"],
        ["settings", `我点赞的 ${likes?.likedWords?.length || ""}`],
      ];

  const goToAccount = () => {
    setTab("settings");
    setSettingsSection("account");
  };
  const goToCreated = () => {
    setTab("settings");
    setSettingsSection("created");
  };
  const goToCreate = () => setTab("create");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
      onClick={closePanel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="蓝色词典社区"
        className="flex max-h-[90dvh] w-full flex-col rounded-t-lg bg-white sm:m-5 sm:w-[42rem] sm:rounded-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-4 sm:px-5">
          <h2 className="text-lg">
            {community.enabled ? (
              <>
                社区 <span className="text-kleinBlue">Community</span>
              </>
            ) : (
              <>
                词条工坊 <span className="text-kleinBlue">Studio</span>
              </>
            )}
          </h2>
          <button aria-label="关闭" className="p-2 text-2xl" onClick={closePanel}>
            <IoClose />
          </button>
        </div>

        <nav className="flex gap-4 overflow-x-auto border-b border-gray-200 px-4 text-sm sm:px-5">
          {tabs.map(([value, label]) => (
            <button
              key={value}
              type="button"
              disabled={recovering && value !== "settings"}
              onClick={() => setTab(value)}
              className={`inline-flex shrink-0 items-center gap-1 border-b-2 py-2 ${
                tab === value
                  ? "border-kleinBlue text-kleinBlue font-medium"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              {value === "settings" && <HiOutlineCog size={15} aria-hidden="true" />}
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="overflow-y-auto px-4 py-4 sm:px-5">
          {tab === "community" && community.enabled && (
            <CommunityTab
              community={community}
              likes={likes}
              onOpenWord={onOpenWord}
              goToCreate={goToCreate}
            />
          )}
          {tab === "create" && (
            <AiTermStudio
              community={community}
              builtInTerms={builtInTerms}
              onOpenWord={onOpenWord}
              goToAccount={goToAccount}
              goToCreated={goToCreated}
            />
          )}
          {tab === "settings" && (
            <SettingsTab
              community={community}
              likes={likes}
              builtInTerms={builtInTerms}
              onOpenWord={onOpenWord}
              goToCreate={goToCreate}
              section={settingsSection}
              setSection={setSettingsSection}
              recoveryAction={recoveryAction}
              onCancelRecovery={closePanel}
            />
          )}
          {tab === "review" && community.isAdmin && (
            <ReviewTab community={community} builtInTerms={builtInTerms} />
          )}
        </div>
      </div>
    </div>
  );
}

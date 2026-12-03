import { useEffect, useState } from "react";
import { IoClose } from "react-icons/io5";
import { toWord } from "@/hooks/useCommunity";

const STATUS = {
  pending_review: { label: "待审核", className: "bg-amber-100 text-amber-800" },
  published: { label: "已公开", className: "bg-blue-100 text-kleinBlue" },
  rejected: { label: "已退回", className: "bg-red-100 text-red-700" },
  withdrawn: { label: "已撤回", className: "bg-gray-100 text-gray-600" },
};

const EMPTY_ENTRY = { term: "", term_en: "", definition: "", definition_en: "", attribution: "" };

const inputClass =
  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-kleinBlue focus:outline-none focus:ring-1 focus:ring-kleinBlue";
const primaryButton =
  "rounded-md bg-kleinBlue px-4 py-2 text-sm text-white disabled:opacity-50";
const quietButton =
  "rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:border-kleinBlue hover:text-kleinBlue disabled:opacity-50";

function useAction() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const perform = async (fn, success) => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await fn();
      if (success) setMessage({ ok: true, text: typeof success === "function" ? success(result) : success });
      return true;
    } catch (error) {
      setMessage({ ok: false, text: error.message });
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, message, setMessage, perform };
}

function Notice({ message }) {
  if (!message) return null;
  return (
    <p role="status" className={`text-sm ${message.ok ? "text-kleinBlue" : "text-red-600"}`}>
      {message.text}
    </p>
  );
}

function StatusBadge({ status }) {
  const s = STATUS[status];
  return <span className={`shrink-0 rounded px-2 py-0.5 text-xs ${s.className}`}>{s.label}</span>;
}

function EntrySummary({ entry }) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-lg noto-serif-sc-regular">{entry.term}</span>
        {entry.term_en && <span className="text-sm text-gray-500">{entry.term_en}</span>}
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

function AccountTab({ community }) {
  const { busy, message, perform } = useAction();
  const [mode, setMode] = useState("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    setDisplayName(community.profile?.display_name ?? "");
  }, [community.profile?.display_name]);

  if (community.recovering) {
    return (
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          perform(() => community.updatePassword(password), "密码已更新。");
        }}
      >
        <h3 className="font-medium">设置新密码</h3>
        <input className={inputClass} type="password" autoComplete="new-password" minLength={6} required
          placeholder="新密码（至少 6 位）" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className={primaryButton} disabled={busy}>保存新密码</button>
        <Notice message={message} />
      </form>
    );
  }

  if (community.user) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          已登录：<span className="text-gray-900">{community.user.email}</span>
          {community.isAdmin && <span className="ml-2 rounded bg-kleinBlue px-2 py-0.5 text-xs text-white">审核员</span>}
        </p>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            perform(() => community.updateDisplayName(displayName.trim()), "昵称已保存。");
          }}
        >
          <label className="block text-sm text-gray-700" htmlFor="display-name">昵称（投稿默认署名）</label>
          <div className="flex gap-2">
            <input id="display-name" className={inputClass} maxLength={40} required
              value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            <button className={primaryButton} disabled={busy}>保存</button>
          </div>
        </form>
        <button className={quietButton} onClick={() => community.signOut()}>退出登录</button>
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
        (r) => (r.needsConfirmation ? "注册成功。请查收确认邮件，点击链接后再登录。" : "注册成功。")
      );
    else perform(() => community.resetPassword(email), "如果该邮箱已注册，重置链接已发送。");
  };

  return (
    <form className="space-y-3" onSubmit={submit}>
      <div className="flex gap-4 text-sm">
        {[["signIn", "登录"], ["signUp", "注册"], ["reset", "忘记密码"]].map(([value, label]) => (
          <button key={value} type="button" onClick={() => setMode(value)}
            className={mode === value ? "text-kleinBlue underline underline-offset-4" : "text-gray-500"}>
            {label}
          </button>
        ))}
      </div>
      {mode === "signUp" && (
        <input className={inputClass} maxLength={40} required placeholder="昵称"
          value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
      )}
      <input className={inputClass} type="email" autoComplete="email" required placeholder="邮箱"
        value={email} onChange={(e) => setEmail(e.target.value)} />
      {mode !== "reset" && (
        <input className={inputClass} type="password" minLength={6} required placeholder="密码（至少 6 位）"
          autoComplete={mode === "signUp" ? "new-password" : "current-password"}
          value={password} onChange={(e) => setPassword(e.target.value)} />
      )}
      <button className={primaryButton} disabled={busy}>
        {mode === "signIn" ? "登录" : mode === "signUp" ? "注册" : "发送重置链接"}
      </button>
      <Notice message={message} />
    </form>
  );
}

function EntryForm({ initial, builtInTerms, submitLabel, onSubmit, onCancel }) {
  const { busy, message, perform } = useAction();
  const [fields, setFields] = useState(initial);
  const set = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));
  const existsInBuiltIn = builtInTerms.has(fields.term.trim());

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await perform(() => onSubmit(fields), "已提交，审核通过后会出现在社区。");
        if (ok && !initial.term) setFields((f) => ({ ...EMPTY_ENTRY, attribution: f.attribution }));
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm text-gray-700">
          <span>词语 *</span>
          <input className={inputClass} required maxLength={40} value={fields.term} onChange={set("term")} />
        </label>
        <label className="space-y-1 text-sm text-gray-700">
          <span>英文</span>
          <input className={inputClass} maxLength={80} value={fields.term_en} onChange={set("term_en")} />
        </label>
      </div>
      {existsInBuiltIn && (
        <p className="text-xs text-gray-500">词典里已有「{fields.term.trim()}」，你的释义会作为另一种解释出现。</p>
      )}
      <label className="block space-y-1 text-sm text-gray-700">
        <span>释义 *</span>
        <textarea className={inputClass} required maxLength={200} rows={2} value={fields.definition} onChange={set("definition")} />
      </label>
      <label className="block space-y-1 text-sm text-gray-700">
        <span>英文释义</span>
        <textarea className={inputClass} maxLength={300} rows={2} value={fields.definition_en} onChange={set("definition_en")} />
      </label>
      <label className="block space-y-1 text-sm text-gray-700">
        <span>署名 *</span>
        <input className={inputClass} required maxLength={40} value={fields.attribution} onChange={set("attribution")} />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button className={primaryButton} disabled={busy}>{submitLabel}</button>
        {onCancel && <button type="button" className={quietButton} onClick={onCancel}>取消</button>}
      </div>
      <Notice message={message} />
    </form>
  );
}

function SubmitTab({ community, builtInTerms, goToAccount }) {
  if (!community.user) {
    return (
      <p className="text-sm text-gray-600">
        投稿前请先<button className="mx-1 text-kleinBlue underline" onClick={goToAccount}>登录或注册</button>。
        浏览社区词条不需要账号。
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">投稿会先进入审核，通过后对所有人可见。审核前只有你能看到。</p>
      <EntryForm
        initial={{ ...EMPTY_ENTRY, attribution: community.profile?.display_name ?? "" }}
        builtInTerms={builtInTerms}
        submitLabel="提交审核"
        onSubmit={community.submit}
      />
    </div>
  );
}

function MineTab({ community, builtInTerms, onOpenWord, goToAccount }) {
  const { busy, message, perform } = useAction();
  const [editing, setEditing] = useState(null);

  if (!community.user) {
    return (
      <p className="text-sm text-gray-600">
        <button className="mr-1 text-kleinBlue underline" onClick={goToAccount}>登录</button>后查看你的投稿。
      </p>
    );
  }
  if (community.mine.length === 0) return <p className="text-sm text-gray-600">还没有投稿。</p>;

  return (
    <div className="space-y-3">
      <Notice message={message} />
      {community.mine.map((entry) =>
        editing === entry.id ? (
          <div key={entry.id} className="rounded-md border border-kleinBlue p-3">
            <EntryForm
              initial={{
                term: entry.term, term_en: entry.term_en, definition: entry.definition,
                definition_en: entry.definition_en, attribution: entry.attribution,
              }}
              builtInTerms={builtInTerms}
              submitLabel="保存并重新提交"
              onSubmit={async (fields) => {
                await community.resubmit(entry.id, fields);
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          </div>
        ) : (
          <div key={entry.id} className="space-y-2 rounded-md border border-gray-200 p-3">
            <div className="flex items-start justify-between gap-3">
              <EntrySummary entry={entry} />
              <StatusBadge status={entry.status} />
            </div>
            {entry.status === "rejected" && entry.rejection_reason && (
              <p className="rounded bg-red-50 px-2 py-1 text-xs text-red-700">退回原因：{entry.rejection_reason}</p>
            )}
            {entry.status === "published" && (
              <p className="text-xs text-gray-500">修改已公开的词条会使其暂时下线，重新审核后再公开。</p>
            )}
            <div className="flex flex-wrap gap-2">
              {entry.status === "published" && (
                <button className={quietButton} onClick={() => onOpenWord(toWord(entry))}>查看卡片</button>
              )}
              <button className={quietButton} disabled={busy} onClick={() => setEditing(entry.id)}>
                {entry.status === "pending_review" ? "修改" : "修改并重新提交"}
              </button>
              {(entry.status === "rejected" || entry.status === "withdrawn") && (
                <button className={quietButton} disabled={busy}
                  onClick={() => perform(() => community.resubmit(entry.id, {}), "已重新提交。")}>
                  直接重新提交
                </button>
              )}
              {(entry.status === "pending_review" || entry.status === "published") && (
                <button className={quietButton} disabled={busy}
                  onClick={() => perform(() => community.withdraw(entry.id), "已撤回。")}>
                  撤回
                </button>
              )}
              <button className={`${quietButton} hover:!border-red-500 hover:!text-red-600`} disabled={busy}
                onClick={() => {
                  if (window.confirm(`删除「${entry.term}」？此操作无法撤销。`))
                    perform(() => community.remove(entry.id), "已删除。");
                }}>
                删除
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}

function ReviewTab({ community }) {
  const { busy, message, perform } = useAction();
  const [reasons, setReasons] = useState({});

  return (
    <div className="space-y-3">
      <Notice message={message} />
      {community.queue.length === 0 && <p className="text-sm text-gray-600">没有待审核的投稿。</p>}
      {community.queue.map((entry) => (
        <div key={entry.id} className="space-y-2 rounded-md border border-gray-200 p-3">
          <EntrySummary entry={entry} />
          <p className="text-xs text-gray-500">
            投稿人：{entry.owner?.display_name || "未设置昵称"} · {new Date(entry.submitted_at).toLocaleString()}
          </p>
          <textarea className={inputClass} rows={1} maxLength={500} placeholder="退回原因（退回时必填）"
            value={reasons[entry.id] ?? ""} onChange={(e) => setReasons((r) => ({ ...r, [entry.id]: e.target.value }))} />
          <div className="flex gap-2">
            <button className={primaryButton} disabled={busy}
              onClick={() => perform(() => community.review(entry.id, "approve"), `已批准「${entry.term}」。`)}>
              批准
            </button>
            <button className={quietButton} disabled={busy || !(reasons[entry.id] ?? "").trim()}
              onClick={() => perform(() => community.review(entry.id, "reject", reasons[entry.id]), `已退回「${entry.term}」。`)}>
              退回
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function CommunityTab({ community, onOpenWord }) {
  const { busy, message, perform } = useAction();
  if (community.published.length === 0)
    return <p className="text-sm text-gray-600">社区还没有公开的词条。成为第一个投稿的人吧。</p>;
  return (
    <div className="space-y-2">
      <Notice message={message} />
      {community.published.map((entry) => (
        <div key={entry.id} className="flex items-start justify-between gap-3 rounded-md border border-gray-200 p-3">
          <button className="min-w-0 flex-1 text-left" onClick={() => onOpenWord(toWord(entry))}>
            <EntrySummary entry={entry} />
          </button>
          {community.isAdmin && (
            <button className={quietButton} disabled={busy}
              onClick={() => {
                const reason = window.prompt(`下线「${entry.term}」的原因：`);
                if (reason?.trim()) perform(() => community.review(entry.id, "reject", reason), "已下线并退回给作者。");
              }}>
              下线
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------

export default function CommunityPanel({ open, onClose, community, builtInTerms, onOpenWord }) {
  const [tab, setTab] = useState("community");

  useEffect(() => {
    if (community.recovering) setTab("account");
  }, [community.recovering]);

  useEffect(() => {
    if (!open) return;
    community.refresh();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const tabs = [
    ["community", `社区词条 ${community.published.length || ""}`],
    ["submit", "投稿"],
    ["mine", "我的投稿"],
    ...(community.isAdmin ? [["review", `待审 ${community.queue.length || ""}`]] : []),
    ["account", community.user ? "账号" : "登录"],
  ];
  const goToAccount = () => setTab("account");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="蓝色词典社区"
        className="flex max-h-[90dvh] w-full flex-col rounded-t-lg bg-white sm:m-5 sm:w-[40rem] sm:rounded-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-4 sm:px-5">
          <h2 className="text-lg">
            社区 <span className="text-kleinBlue">Community</span>
          </h2>
          <button aria-label="关闭" className="p-2 text-2xl" onClick={onClose}><IoClose /></button>
        </div>
        <nav className="flex gap-4 overflow-x-auto border-b border-gray-200 px-4 text-sm sm:px-5">
          {tabs.map(([value, label]) => (
            <button key={value} onClick={() => setTab(value)}
              className={`shrink-0 border-b-2 py-2 ${tab === value ? "border-kleinBlue text-kleinBlue" : "border-transparent text-gray-500"}`}>
              {label}
            </button>
          ))}
        </nav>
        <div className="overflow-y-auto px-4 py-4 sm:px-5">
          {tab === "community" && <CommunityTab community={community} onOpenWord={onOpenWord} />}
          {tab === "submit" && <SubmitTab community={community} builtInTerms={builtInTerms} goToAccount={goToAccount} />}
          {tab === "mine" && <MineTab community={community} builtInTerms={builtInTerms} onOpenWord={onOpenWord} goToAccount={goToAccount} />}
          {tab === "review" && community.isAdmin && <ReviewTab community={community} />}
          {tab === "account" && <AccountTab community={community} />}
        </div>
      </div>
    </div>
  );
}

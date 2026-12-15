"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { HiOutlineArrowLeft, HiOutlineRefresh, HiOutlineSparkles } from "react-icons/hi";
import { data as builtInData } from "@/public/data/data";
import useCommunity from "@/hooks/useCommunity";
import FrankieSignature from "./FrankieSignature";
import MiniBlueCard from "./MiniBlueCard";

const builtInTerms = new Set(builtInData.map((item) => item.中文));

function filterEntries(list, search) {
  const q = search.trim().toLowerCase();
  if (!q) return list;
  return list.filter((entry) =>
    [entry.term, entry.term_en, entry.definition, entry.definition_en, entry.attribution, entry.owner?.display_name]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(q))
  );
}

const inputClass =
  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-kleinBlue focus:outline-none focus:ring-1 focus:ring-kleinBlue";
const primaryButton =
  "rounded-md bg-kleinBlue px-4 py-2 text-sm text-white hover:bg-blue-900 disabled:opacity-50 transition-colors";
const quietButton =
  "rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:border-kleinBlue hover:text-kleinBlue disabled:opacity-50 transition-colors";

function AdminSignIn({ community }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await community.signIn(email, password);
    } catch (err) {
      setError(err?.message || "登录失败，请检查账号与密码。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-medium text-gray-900">管理员登录</h2>
      <p className="mt-1 text-sm text-gray-500">
        请使用具有蓝色词典审核权限的账号登录，以审核社区用户提交的词条。
      </p>
      <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
        <input
          type="email"
          required
          autoComplete="email"
          placeholder="管理员邮箱"
          className={inputClass}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          required
          autoComplete="current-password"
          placeholder="密码"
          className={inputClass}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" className={`${primaryButton} w-full`} disabled={busy}>
          {busy ? "登录中…" : "登录管理后台"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </div>
  );
}

export default function ManageConsole() {
  const community = useCommunity();
  const [activeTab, setActiveTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [reasons, setReasons] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);

  const pendingList = useMemo(() => filterEntries(community.queue, search), [community.queue, search]);
  const publishedList = useMemo(() => filterEntries(community.published, search), [community.published, search]);
  const rejectedList = useMemo(() => filterEntries(community.adminRejected, search), [community.adminRejected, search]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await community.refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const handleReview = async (entry, decision) => {
    setBusyId(entry.id);
    setNotice(null);
    try {
      const reason = reasons[entry.id] ?? "";
      await community.review(entry.id, decision, decision === "reject" ? reason : null);
      setReasons((prev) => {
        const next = { ...prev };
        delete next[entry.id];
        return next;
      });
      setNotice({
        ok: true,
        text:
          decision === "approve"
            ? `已批准并公开「${entry.term}」，词条现已在蓝色词典上线。`
            : `已退回「${entry.term}」，状态已同步至作者的「设置 → 我制作的词条」。`,
      });
    } catch (error) {
      setNotice({ ok: false, text: error.message || "审核操作失败，请重试。" });
    } finally {
      setBusyId(null);
    }
  };

  const handleTakeDown = async (entry) => {
    const reason = window.prompt(`下线「${entry.term}」的备注/原因（可选，留空也可下线）：`, "");
    if (reason === null) return;
    setBusyId(entry.id);
    setNotice(null);
    try {
      await community.review(entry.id, "reject", reason);
      setNotice({ ok: true, text: `已下线「${entry.term}」并退回给作者。` });
    } catch (error) {
      setNotice({ ok: false, text: error.message || "下线操作失败。" });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs text-gray-600 hover:border-kleinBlue hover:text-kleinBlue"
            >
              <HiOutlineArrowLeft size={14} aria-hidden="true" />
              <span>返回词典</span>
            </Link>
            <div className="flex items-baseline gap-2">
              <span className="inline-flex items-baseline gap-1 text-lg text-kleinBlue font-sans" aria-label="Frankie Dictionary">
                <span className="sr-only">Frankie </span>
                <FrankieSignature className="inline-block h-[1.35em] w-auto shrink-0 translate-y-[0.15em]" />
                <span>Dictionary</span>
              </span>
              <span className="text-sm text-gray-400">/</span>
              <h1 className="text-base font-medium text-gray-900">管理员审核后台</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {community.user && (
              <span className="hidden text-xs text-gray-500 sm:inline">{community.user.email}</span>
            )}
            {community.isAdmin && (
              <button
                type="button"
                className={quietButton}
                disabled={refreshing}
                onClick={handleRefresh}
              >
                <span className="inline-flex items-center gap-1">
                  <HiOutlineRefresh className={refreshing ? "animate-spin" : ""} size={14} aria-hidden="true" />
                  <span>刷新队列</span>
                </span>
              </button>
            )}
            {community.user && (
              <button type="button" className={quietButton} onClick={community.signOut}>
                退出
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {!community.enabled ? (
          <div className="mx-auto max-w-lg rounded-xl border border-gray-200 bg-white p-6 text-center">
            <h2 className="text-base font-medium">未配置社区后端</h2>
            <p className="mt-2 text-sm text-gray-500">
              当前环境未配置 Supabase / Frankie One 环境变量，因此社区投稿与审核功能未启用。
            </p>
            <Link href="/" className={`${primaryButton} mt-4 inline-block`}>
              返回首页
            </Link>
          </div>
        ) : !community.ready ? (
          <div className="py-16 text-center text-sm text-gray-500">正在检查登录状态与权限…</div>
        ) : !community.user ? (
          <AdminSignIn community={community} />
        ) : !community.isAdmin ? (
          <div className="mx-auto max-w-lg rounded-xl border border-gray-200 bg-white p-6 text-center space-y-3">
            <h2 className="text-base font-medium text-gray-900">无管理员审核权限</h2>
            <p className="text-sm text-gray-600">
              当前账号（{community.user.email}）不是蓝色词典管理员，无法访问审核队列。
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <Link href="/" className={primaryButton}>
                返回蓝色词典
              </Link>
              <button type="button" className={quietButton} onClick={community.signOut}>
                切换账号
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Stats Overview */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-xl border border-amber-200 bg-white p-4">
                <p className="text-xs text-gray-500">待审核词条</p>
                <p className="mt-1 text-2xl font-semibold text-amber-700">
                  {community.queue.length}
                </p>
              </div>
              <div className="rounded-xl border border-blue-200 bg-white p-4">
                <p className="text-xs text-gray-500">已公开社区词条</p>
                <p className="mt-1 text-2xl font-semibold text-kleinBlue">
                  {community.published.length}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-xs text-gray-500">已退回记录</p>
                <p className="mt-1 text-2xl font-semibold text-gray-700">
                  {community.adminRejected.length}
                </p>
              </div>
            </div>

            {notice && (
              <div
                role="status"
                className={`rounded-lg px-4 py-3 text-sm ${
                  notice.ok
                    ? "border border-blue-200 bg-blue-50 text-kleinBlue"
                    : "border border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {notice.text}
              </div>
            )}

            {/* Tabs + Search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex rounded-lg bg-gray-200/70 p-1 text-sm">
                {[
                  ["pending", `待审核 (${community.queue.length})`],
                  ["published", `已公开 (${community.published.length})`],
                  ["rejected", `已退回 (${community.adminRejected.length})`],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setActiveTab(value)}
                    className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                      activeTab === value
                        ? "bg-white text-kleinBlue shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                type="search"
                placeholder="筛选词语、释义或作者…"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm focus:border-kleinBlue focus:outline-none focus:ring-1 focus:ring-kleinBlue sm:w-64"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Pending Review Queue */}
            {activeTab === "pending" && (
              <div className="space-y-4">
                {pendingList.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center text-sm text-gray-500">
                    {search.trim() ? "没有匹配的待审核词条。" : "太棒了，当前没有待审核的词条。"}
                  </div>
                ) : (
                  pendingList.map((entry) => (
                    <article
                      key={entry.id}
                      className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:grid-cols-[1fr_20rem]"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                            待审核
                          </span>
                          {entry.source === "ai" && (
                            <span className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-0.5 text-xs text-kleinBlue">
                              <HiOutlineSparkles size={12} aria-hidden="true" />
                              <span>AI 制作</span>
                            </span>
                          )}
                          {builtInTerms.has(entry.term) && (
                            <span className="rounded bg-blue-50 px-2 py-0.5 text-xs text-kleinBlue">
                              内置词典已有同名项（将作为补充释义）
                            </span>
                          )}
                        </div>

                        <dl className="grid gap-2 text-sm sm:grid-cols-2">
                          <div>
                            <dt className="text-xs text-gray-400">中文词语</dt>
                            <dd className="text-lg font-medium noto-serif-sc-regular">
                              {entry.term}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-gray-400">英文</dt>
                            <dd className="text-gray-700">{entry.term_en || "（未填）"}</dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-xs text-gray-400">中文释义</dt>
                            <dd className="text-gray-900 break-words">{entry.definition}</dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-xs text-gray-400">英文释义</dt>
                            <dd className="text-gray-600 break-words">
                              {entry.definition_en || "（未填）"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-gray-400">卡片署名</dt>
                            <dd className="text-gray-700">{entry.attribution}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-gray-400">提交信息</dt>
                            <dd className="text-xs text-gray-500">
                              {entry.owner?.display_name || "未设置昵称"} ·{" "}
                              {entry.submitted_at
                                ? new Date(entry.submitted_at).toLocaleString()
                                : ""}
                            </dd>
                          </div>
                        </dl>

                        <div className="space-y-2 border-t border-gray-100 pt-3">
                          <label className="block text-xs text-gray-500">
                            审核备注 / 退回原因（退回时可选，作者可在设置页查看）
                          </label>
                          <textarea
                            className={inputClass}
                            rows={2}
                            maxLength={500}
                            placeholder="例如：释义很有意思，建议再凝练一些…"
                            value={reasons[entry.id] ?? ""}
                            onChange={(e) =>
                              setReasons((prev) => ({ ...prev, [entry.id]: e.target.value }))
                            }
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className={primaryButton}
                              disabled={busyId === entry.id}
                              onClick={() => handleReview(entry, "approve")}
                            >
                              {busyId === entry.id ? "处理中…" : "批准并公开"}
                            </button>
                            <button
                              type="button"
                              className={`${quietButton} text-red-600 hover:!border-red-500 hover:!text-red-600`}
                              disabled={busyId === entry.id}
                              onClick={() => handleReview(entry, "reject")}
                            >
                              退回
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col justify-center">
                        <p className="mb-1.5 text-xs text-gray-400">上线卡片预览</p>
                        <MiniBlueCard
                          term={entry.term}
                          termEn={entry.term_en}
                          definition={entry.definition}
                          definitionEn={entry.definition_en}
                          attribution={entry.attribution}
                          badge="社区投稿"
                        />
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}

            {/* Published Community Entries */}
            {activeTab === "published" && (
              <div className="space-y-3">
                {publishedList.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center text-sm text-gray-500">
                    暂无已公开的社区词条。
                  </div>
                ) : (
                  publishedList.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-start"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-lg noto-serif-sc-regular">{entry.term}</span>
                          {entry.term_en && (
                            <span className="text-sm text-gray-500">{entry.term_en}</span>
                          )}
                          <span className="rounded bg-blue-100 px-2 py-0.5 text-xs text-kleinBlue">
                            已公开
                          </span>
                          {entry.source === "ai" && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] text-kleinBlue">
                              AI 制作
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-800 break-words">释义：{entry.definition}</p>
                        {entry.definition_en && (
                          <p className="text-xs text-gray-500 break-words">{entry.definition_en}</p>
                        )}
                        <p className="text-xs text-gray-400">
                          署名：{entry.attribution} · 公开于{" "}
                          {entry.published_at ? new Date(entry.published_at).toLocaleString() : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        className={`${quietButton} shrink-0 text-red-600 hover:!border-red-500 hover:!text-red-600`}
                        disabled={busyId === entry.id}
                        onClick={() => handleTakeDown(entry)}
                      >
                        下线并退回
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Rejected History */}
            {activeTab === "rejected" && (
              <div className="space-y-3">
                {rejectedList.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center text-sm text-gray-500">
                    暂无已退回记录。
                  </div>
                ) : (
                  rejectedList.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-gray-200 bg-white p-4 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-lg noto-serif-sc-regular">{entry.term}</span>
                          {entry.term_en && (
                            <span className="text-sm text-gray-500">{entry.term_en}</span>
                          )}
                        </div>
                        <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">
                          已退回
                        </span>
                      </div>
                      <p className="text-sm text-gray-800 break-words">释义：{entry.definition}</p>
                      {entry.rejection_reason && (
                        <p className="rounded bg-red-50 px-2.5 py-1 text-xs text-red-700">
                          退回备注：{entry.rejection_reason}
                        </p>
                      )}
                      <p className="text-xs text-gray-400">
                        作者：{entry.owner?.display_name || "未设置昵称"} · 署名：{entry.attribution} · 审核于{" "}
                        {entry.reviewed_at ? new Date(entry.reviewed_at).toLocaleString() : ""}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

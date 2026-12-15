"use client";
import { useState, useEffect, useMemo, useCallback } from "react";
import { data } from "@/public/data/data";
import { HiOutlineCog, HiOutlineSparkles, HiOutlineUserGroup } from "react-icons/hi";
import BlueCard from "@/components/BlueCard";
import Footer from "@/components/Footer";
import useFuseSearch from "@/hooks/useFuseSearch";
import SearchInput from "@/components/SearchInput";
import Title from "@/components/Title";
import Vinyl from "@/components/Vinyl";
import ParticleRain from "@/components/ParticleRain";
import { PlaybackProvider } from "@/contexts/PlaybackContext";
import CommunityPanel from "@/components/CommunityPanel";
import useCommunity, { toWord } from "@/hooks/useCommunity";
import useLikedWords from "@/hooks/useLikedWords";

// Built-in words keep their original fields; a key distinguishes them from
// community entries that share the same word.
const builtInWords = data.map((item, index) => ({ ...item, key: `b:${index}` }));
const builtInTerms = new Set(data.map((item) => item.中文));
const sameWord = (a, b) => (a?.key && b?.key ? a.key === b.key : a?.中文 === b?.中文);

export default function Home() {
  const community = useCommunity();
  const likes = useLikedWords({
    userId: community.recovering ? null : community.user?.id ?? null,
    enabled: community.enabled,
  });
  const [communityOpen, setCommunityOpen] = useState(false);
  const [communityTab, setCommunityTab] = useState("community");
  const [settingsSection, setSettingsSection] = useState("liked");
  const communityVisible = communityOpen || community.recovering;
  const closeCommunity = useCallback(() => setCommunityOpen(false), []);

  const openCommunityPanel = useCallback((tab = "community", section = "liked") => {
    setCommunityTab(tab);
    setSettingsSection(section);
    setCommunityOpen(true);
  }, []);

  useEffect(() => {
    if (community.recovering) {
      setCommunityTab("settings");
      setSettingsSection("account");
      setCommunityOpen(true);
    }
  }, [community.recovering]);

  const words = useMemo(
    () => [...builtInWords, ...community.published.map(toWord)],
    [community.published]
  );
  const [query, setQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [isRandomWord, setIsRandomWord] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);

  const [randomIndex, setRandomIndex] = useState(0);

  useEffect(() => {
    setRandomIndex(Math.floor(Math.random() * words.length));
  }, []);

  const placeholder = words[randomIndex];
  const results = useFuseSearch(words, query);

  const openWord = (word) => {
    setSelectedItem(word);
    setQuery(word.中文);
    setShowExplanation(true);
    setIsRandomWord(false);
    const index = words.findIndex((item) => sameWord(item, word));
    setCurrentWordIndex(index !== -1 ? index : 0);
  };

  // Handle shared links: ?word=<built-in word> or ?entry=<community entry id>.
  // Community entries arrive after the first render, so keep checking until
  // the shared entry is found or the published list has loaded.
  const [pendingShare, setPendingShare] = useState(null);
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const sharedWord = urlParams.get("word");
    const sharedEntry = urlParams.get("entry");
    if (!sharedWord && !sharedEntry) return;
    setPendingShare({ word: sharedWord, entry: sharedEntry });
  }, []);

  useEffect(() => {
    if (!pendingShare) return;
    const found = pendingShare.entry
      ? words.find((item) => item.id === pendingShare.entry)
      : words.find((item) => item.中文 === pendingShare.word);
    const settled =
      found || !pendingShare.entry || !community.enabled || community.publishedLoaded;
    if (found) openWord(found);
    if (settled) {
      setPendingShare(null);
      // Clean up the URL without refreshing the page (after the router has
      // finished hydrating, so it does not restore the query).
      window.history.replaceState(
        window.history.state,
        document.title,
        window.location.origin + window.location.pathname
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingShare, words, community.publishedLoaded]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // The community panel handles its own keys (typing, Escape).
      if (communityVisible) return;

      // ESC key closes modal if open
      if (e.key === "Escape" && showExplanation) {
        e.preventDefault();
        handleCloseModal();
      }

      // Ctrl/Cmd + K focuses search input
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        const searchInput = document.querySelector('input[type="text"]');
        if (searchInput) {
          searchInput.focus();
        }
      }

      // Ctrl/Cmd + R for random word (when modal is not open)
      if ((e.ctrlKey || e.metaKey) && e.key === "r" && !showExplanation) {
        e.preventDefault();
        handleRandom();
      }

      // Arrow keys for navigation when modal is not open
      if (!showExplanation) {
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          handlePreviousWord();
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          handleNextWord();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showExplanation, currentWordIndex, communityVisible, words]);

  const handleSelect = (item) => {
    setShowExplanation(true);
    setSelectedItem(item);
    setQuery(item.中文);
    setIsRandomWord(false);
    // Update current word index for navigation
    const index = words.findIndex((word) => sameWord(word, item));
    setCurrentWordIndex(index !== -1 ? index : 0);
  };

  const handleOpenModal = () => {
    if (results.length === 0 && query) {
      return;
    }

    if (results.length === 0 && !query) {
      setShowExplanation(true);
      setSelectedItem(placeholder);
      setIsRandomWord(true);
      const index = words.findIndex((word) => sameWord(word, placeholder));
      setCurrentWordIndex(index !== -1 ? index : randomIndex);
      return;
    }

    if (results.length > 0 && results[0].中文 === query) {
      setShowExplanation(true);
      setSelectedItem(results[0]);
      setIsRandomWord(false);
      const index = words.findIndex((word) => sameWord(word, results[0]));
      setCurrentWordIndex(index !== -1 ? index : 0);
    }
  };

  const handleCloseModal = () => {
    setShowExplanation(false);
    setSelectedItem(null);

    if (isRandomWord) {
      setRandomIndex(Math.floor(Math.random() * words.length));
      setIsRandomWord(false);
    }
  };

  const handleClearSearch = () => {
    setQuery("");
    setSelectedItem(null);
    const newRandomIndex = Math.floor(Math.random() * words.length);
    setRandomIndex(newRandomIndex);
    setIsRandomWord(false);
  };

  const handleRandom = () => {
    setSelectedItem(null);
    setQuery("");
    const newRandomIndex = Math.floor(Math.random() * words.length);
    setRandomIndex(newRandomIndex);
    setCurrentWordIndex(newRandomIndex);
    setIsRandomWord(false);
  };

  const handlePreviousWord = () => {
    const newIndex =
      currentWordIndex > 0 ? currentWordIndex - 1 : words.length - 1;
    setCurrentWordIndex(newIndex);
    const newWord = words[newIndex];
    setSelectedItem(newWord);
    setQuery(newWord.中文);
  };

  const handleNextWord = () => {
    const newIndex =
      currentWordIndex < words.length - 1 ? currentWordIndex + 1 : 0;
    setCurrentWordIndex(newIndex);
    const newWord = words[newIndex];
    setSelectedItem(newWord);
    setQuery(newWord.中文);
  };

  const handleShuffle = (newWord) => {
    setSelectedItem(newWord);
    setQuery(newWord.中文);
    const index = words.findIndex((word) => sameWord(word, newWord));
    setCurrentWordIndex(index !== -1 ? index : 0);
    setIsRandomWord(false);
  };

  const filteredData = selectedItem || (query ? results[0] : []);

  return (
    <PlaybackProvider>
      <div className="flex flex-col h-screen items-center justify-center relative">
        {/* Main Content Stack with top margin */}
        <div
          className="flex flex-col items-center w-full"
          style={{ marginTop: "18vh" }}
        >
          <Vinyl />
          <Title />
          <div className="my-4 w-full flex justify-center z-10">
            <SearchInput
              query={query}
              setQuery={setQuery}
              defaultText={placeholder?.中文}
              onSelect={handleSelect}
              results={results}
              onRandom={handleRandom}
              onConfirm={handleOpenModal}
              isModalOpen={showExplanation || communityVisible}
            />
          </div>
        </div>
        <div className="flex-grow flex items-center justify-center w-full">
          <BlueCard
            show={showExplanation}
            onClose={handleCloseModal}
            data={filteredData}
            words={words}
            onShuffle={handleShuffle}
            onClearSearch={handleClearSearch}
            isWordLiked={likes.isWordLiked}
            onToggleLike={likes.toggleLike}
          />
        </div>
        <Footer />
        <div className="fixed top-4 right-4 z-40 flex items-center gap-2">
          <button
            type="button"
            onClick={() => openCommunityPanel("create")}
            className="flex items-center gap-1.5 rounded-full border border-kleinBlue/25 bg-white/90 px-3 py-2 text-sm text-kleinBlue shadow-sm backdrop-blur hover:border-kleinBlue hover:bg-white transition-colors"
            aria-label="打开 AI 制作词条"
          >
            <HiOutlineSparkles size={16} aria-hidden="true" />
            <span>AI 制作</span>
          </button>
          {community.enabled && (
            <button
              type="button"
              onClick={() => openCommunityPanel("community")}
              className="flex items-center gap-2 rounded-full bg-kleinBlue px-3 py-2 text-sm text-white shadow hover:bg-blue-900 transition-colors"
              aria-label="打开社区：词条、创作与审核"
            >
              <HiOutlineUserGroup size={18} aria-hidden="true" />
              <span>社区</span>
              {community.isAdmin && community.queue.length > 0 && (
                <span className="rounded-full bg-white px-1.5 text-xs text-kleinBlue">
                  {community.queue.length}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => openCommunityPanel("settings", "liked")}
            className="flex items-center justify-center rounded-full border border-gray-200 bg-white/90 p-2 text-gray-700 shadow-sm backdrop-blur hover:border-kleinBlue hover:text-kleinBlue transition-colors"
            aria-label="打开社区设置：点赞与制作的词条"
            title="设置（点赞的词条、制作的词条与账号）"
          >
            <HiOutlineCog size={18} aria-hidden="true" />
          </button>
        </div>
        <CommunityPanel
          open={communityVisible}
          initialTab={communityTab}
          initialSettingsSection={settingsSection}
          onClose={closeCommunity}
          community={community}
          likes={likes}
          builtInTerms={builtInTerms}
          onOpenWord={(word) => {
            setCommunityOpen(false);
            openWord(word);
          }}
        />
        {/* Particle Rain Background */}
        <ParticleRain />
      </div>
    </PlaybackProvider>
  );
}

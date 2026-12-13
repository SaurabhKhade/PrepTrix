import { useState, useEffect } from "react";

const METADATA = {
  dsa: { title: "DSA Interview", icon: "🧠", file: "dsa.md" },
  lld: { title: "LLD / Machine Coding", icon: "🏗️", file: "lld.md" },
  hld: { title: "HLD / System Design", icon: "🌐", file: "hld.md" },
  ai: { title: "AI Systems", icon: "🤖", file: "ai.md" },
  mockInterview: { title: "Mini Mock Loop", icon: "🎯", file: "mock-interview.md" },
  fullInterview: { title: "Full Mock Loop", icon: "🎯", file: "full-interview.md" }
};

type TabKey = keyof typeof METADATA;

export default function InterviewPrompts() {
  const [activeTab, setActiveTab] = useState<TabKey>("dsa");
  const [promptText, setPromptText] = useState<string>("Loading prompt...");
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setPromptText("Loading...");
    
    fetch(`/prompts/${METADATA[activeTab].file}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load prompt");
        return res.text();
      })
      .then((text) => {
        if (isMounted) setPromptText(text);
      })
      .catch(() => {
        if (isMounted) setPromptText("Error loading prompt. Please try again.");
      });

    return () => { isMounted = false; };
  }, [activeTab]);

  const copyPrompt = () => {
    if (promptText === "Loading..." || promptText.startsWith("Error")) return;
    navigator.clipboard.writeText(promptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    setIsExpanded(false);
    setCopied(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold">AI Interviewer</h1>
        <p className="text-sm text-slate-400">
          Copy these prompts into ChatGPT or Claude to simulate a rigorous Tier-1 interview. 
          You will provide the problem, and the AI will cross-question you like a real interviewer.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
        {(Object.keys(METADATA) as TabKey[]).map((key) => (
          <button
            key={key}
            onClick={() => handleTabChange(key)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === key
                ? "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                : "text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent"
            }`}
          >
            <span>{METADATA[key].icon}</span>
            {METADATA[key].title}
          </button>
        ))}
      </div>

      {/* Prompt Box */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-200 mb-1">
              {METADATA[activeTab].title} Prompt
            </h2>
            <p className="text-sm text-slate-400">
              This prompt forces the AI to act as an interviewer, cross-question you, and evaluate your performance based on the exact 1-10 metrics used in your tracker.
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              onClick={copyPrompt}
              disabled={promptText === "Loading..." || promptText.startsWith("Error")}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:opacity-50"
            >
              {copied ? "Copied!" : "Copy Prompt"}
            </button>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-700"
            >
              {isExpanded ? "Collapse" : "Expand"}
            </button>
          </div>
        </div>

        <div className="relative rounded-lg border border-slate-700 bg-slate-950 p-4">
          <pre 
            className={`text-sm text-slate-300 whitespace-pre-wrap font-mono leading-relaxed transition-all duration-300 ${
              isExpanded ? "max-h-[800px] overflow-y-auto" : "max-h-[8rem] overflow-hidden"
            }`}
          >
            {promptText}
          </pre>
          
          {!isExpanded && (
            <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none rounded-b-lg" />
          )}
        </div>

        <div className="mt-4 text-xs text-slate-500">
          <strong>How to use:</strong> Copy the prompt, paste it into ChatGPT/Claude, and the AI will ask you for a problem. Paste your problem statement, and the interview will begin. At the end, the AI will output a scorecard. Use those scores to fill in the metrics in your Tracker.
        </div>
      </div>
    </div>
  );
}
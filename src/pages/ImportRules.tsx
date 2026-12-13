import { useState } from "react";

const LLM_PROMPT = `You are an expert technical curriculum designer. I need you to generate a study plan in a strict CSV format so I can import it into my tracker application.

The CSV must have EXACTLY these 13 columns in this exact order:
Day_Number,Date,Day_Of_Week,Day_Type,Planned_Hours,Phase,Category,Topic,Task_Details,Status,Completed_Date,Notes,SubTasks

Rules for the columns:
1. Day_Number: Integer starting at 1.
2. Date: YYYY-MM-DD format.
3. Day_Of_Week: Mon, Tue, Wed, Thu, Fri, Sat, Sun.
4. Day_Type: "Weekday" or "Weekend".
5. Planned_Hours: Decimal number (e.g., 1.0, 3.5).
6. Phase: e.g., "Phase 1: Foundations", "Phase 2: Deep Dive".
7. Category: Use standard short names like "DSA", "HLD", "LLD", "Systems", "AI Systems".
8. Topic: A short, 3-5 word high-level title for the day.
9. Task_Details: A detailed paragraph explaining the day's overall goal and context.
10. Status: Always output "Pending".
11. Completed_Date: Always output empty (nothing).
12. Notes: Always output empty (nothing).
13. SubTasks: THIS IS CRITICAL. It must be a single string containing sub-tasks separated by " || " (double pipe). Each sub-task MUST start with a time estimation in "{number}{h|m|min}" format, followed by a space and the task description. Example: "25m read chapter 1 || 50m solve problem A || 30m review"

Validation Rules:
- Ensure the sum of the minutes in SubTasks roughly equals Planned_Hours * 60 (within a 5-minute tolerance).
- Use proper CSV quoting: if any field contains a comma, wrap the entire field in double quotes (e.g., "This is a task, with a comma").
- Do NOT include any extra text, explanations, or markdown outside of the CSV code block. Output ONLY the csv block.

Task: Generate a [INSERT NUMBER OF DAYS]-day study plan for [INSERT TOPIC, e.g., Advanced System Design, Rust Programming, etc.] starting on [INSERT DATE].`;

export default function ImportRules() {
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const copyPrompt = () => {
    navigator.clipboard.writeText(LLM_PROMPT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="prose prose-invert max-w-4xl text-slate-300 pb-12">
      <h1 className="text-2xl font-semibold mb-6">Import Rules & Data Contract</h1>

      {/* AI Prompt Section */}
      <div className="not-prose mb-10 rounded-xl border border-sky-500/30 bg-sky-900/10 p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-sky-400 mb-1">Generate or Restructure a Plan using AI</h2>
            <p className="text-sm text-slate-400">
              Use this prompt to create a brand new study plan from scratch, OR to convert your existing JSON/CSV data into Preptrix's exact format.
            </p>
          </div>
          
          <div className="flex shrink-0 gap-2">
            <button
              onClick={copyPrompt}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-slate-950"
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

        {/* Instructions on How to use the prompt */}
        <div className="mb-4 rounded-lg border border-slate-700/50 bg-slate-950/50 p-4 text-sm">
          <p className="font-medium text-slate-200 mb-2">How to use:</p>
          <ol className="list-decimal list-inside space-y-2 text-slate-400">
            <li>Click <strong>Copy Prompt</strong> and paste it into ChatGPT or Claude.</li>
            <li>Look at the very last line of the prompt (starting with <code>Task:</code>).</li>
            <li>
              <strong>To create a new plan:</strong> Replace the bracketed text with your goal.
              <br />
              <em>Example: "Task: Generate a 30-day study plan for Kubernetes Architecture starting on 2027-06-01."</em>
            </li>
            <li>
              <strong>To restructure existing data:</strong> Delete the bracketed text and paste your raw JSON or CSV right after "Task:".
              <br />
              <em>Example: "Task: Restructure the following data into the format above: [paste your messy data here]"</em>
            </li>
            <li>Save the AI's response as a <code>.csv</code> file and upload it in <strong>Settings</strong>.</li>
          </ol>
        </div>

        {/* Expandable Prompt Box */}
        <div className="relative rounded-lg border border-slate-700 bg-slate-950 p-3">
          <pre 
            className={`text-xs text-slate-400 whitespace-pre-wrap font-mono leading-relaxed transition-all duration-300 ${
              isExpanded ? "max-h-[800px] overflow-y-auto" : "max-h-[4.5rem] overflow-hidden"
            }`}
          >
            {LLM_PROMPT}
          </pre>
          
          {/* Fade overlay when collapsed */}
          {!isExpanded && (
            <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none rounded-b-lg" />
          )}
        </div>
      </div>

      <h2 className="text-lg font-semibold text-slate-200">1. Two Import Modes</h2>
      <p>
        <strong>Mode A — Plan (1 row per day).</strong> Base 12 columns only, or extended without any <code>SubTask_ID</code> filled. The app derives subtasks from the <code>SubTasks</code> column.
      </p>
      <p>
        <strong>Mode B — Progress (1 row per subtask).</strong> <code>SubTask_ID</code> present and unique per row. Loaded 1:1.
      </p>
      <p>Mode is auto-detected. Mixed mode is rejected.</p>

      <h2 className="text-lg font-semibold mt-6 text-slate-200">2. <code>SubTasks</code> Column Format</h2>
      <pre className="rounded bg-slate-900 p-3 text-xs">{`{time} {title} || {time} {title} || {time} {title}`}</pre>
      <ul className="mt-2 list-disc pl-5 space-y-1">
        <li>Separator: <code>||</code> (double pipe).</li>
        <li>Each segment begins with <code>{"{number}{h|hr|hour|m|min|minute}"}</code> (case-insensitive, decimals allowed).</li>
        <li>One or more spaces, then a non-empty title.</li>
        <li>Optional <code>:</code> <code>-</code> <code>–</code> after the time unit.</li>
        <li>Trailing <code>||</code> is ignored.</li>
      </ul>
      <p className="mt-2"><strong>Valid:</strong> <code>25m derive invariants || 50m solve Merge Intervals</code></p>
      <p><strong>Invalid (import rejected):</strong> <code>attempt one problem</code> · <code>25 derive invariants</code> · <code>25m || 50m solve</code></p>

      <h2 className="text-lg font-semibold mt-6 text-slate-200">3. Validation</h2>
      <p>All imports are atomic. Any of the following rejects the whole file:</p>
      <ul className="mt-2 list-disc pl-5 space-y-1">
        <li>Missing any base column</li>
        <li>Invalid <code>Day_Number</code>, <code>Date</code>, <code>Status</code>, <code>Confidence_1_5</code> (now 1-10), <code>Mock_Score</code>, <code>Extra_Metrics</code> (must be JSON), <code>Day_Status_Override</code></li>
        <li>Duplicate <code>SubTask_ID</code> (Mode B) or <code>Day_Number</code> (Mode A)</li>
        <li>Malformed <code>SubTasks</code> segment</li>
        <li>Empty <code>Task_Details</code> and <code>SubTasks</code> (Mode A)</li>
      </ul>
      <p className="mt-2">Warnings only (import proceeds): subtask minutes summing ±5 min off <code>Planned_Hours × 60</code>.</p>

      <h2 className="text-lg font-semibold mt-6 text-slate-200">4. Merge Strategy</h2>
      <ul className="mt-2 list-disc pl-5 space-y-1">
        <li><strong>Replace all</strong> — wipes local progress, loads CSV.</li>
        <li><strong>Merge (newest wins)</strong> — per <code>SubTask_ID</code>, keeps later <code>Updated_At</code>.</li>
        <li><strong>Cancel</strong> — no change.</li>
      </ul>

      <h2 className="text-lg font-semibold mt-6 text-slate-200">5. Encoding</h2>
      <p>UTF-8 (BOM tolerated, exported with BOM). CRLF or LF both accepted. RFC 4180 quoting via PapaParse.</p>

      <h2 className="text-lg font-semibold mt-6 text-slate-200">6. Export Contract</h2>
      <p>
        One row per subtask, 25 columns, base-12 first, <code>Schema_Version = 2.0</code>. File name <code>preptrix-progress-{"{timestamp}"}.csv</code>. Base-only export (12 columns, day-aggregated) is available from Settings.
      </p>
    </div>
  );
}
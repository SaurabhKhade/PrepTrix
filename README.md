# Preptrix 🎯

**Live App:** [https://preptrix.vercel.app](https://preptrix.vercel.app)

**Preptrix** is a local-first, privacy-focused interview preparation tracker built specifically for software engineers targeting Tier-1 companies (like Atlassian, Microsoft, Amazon, and Nutanix). 

It replaces messy spreadsheets and scattered notes with a strict, structured system that tracks your daily progress, hours invested, and confidence levels—without ever asking you to create an account.

---

## 🧠 Why Preptrix?

Preparing for Tier-1 interviews is a marathon. You have to balance DSA, System Design, LLD, and Behavioral rounds over months. Most people use Notion or Google Sheets, but they suffer from:
- **Data loss:** Accidentally deleting a row or breaking a formula.
- **Privacy concerns:** Putting your personal career journey on a server.
- **Lack of structure:** Not knowing exactly what to do on a random Tuesday.

**Preptrix solves this by being completely local.** No logins. No servers. Your data lives safely in your browser's IndexedDB. It gives you a strict 121-day curriculum (Jan 1 – May 1, 2027) broken down into bite-sized, trackable sub-tasks. 

---

## 🚀 How to Use It

1. **Open the App:** Go to [preptrix.vercel.app](https://preptrix.vercel.app). Bookmark it.
2. **Start Tracking:** Head to the **Tracker** page. The timeline automatically jumps to your first pending day. 
3. **Log Your Work:** Expand any day to see its sub-tasks. Check off what you did, log your actual hours, rate your confidence (1-5 stars), and log any mistakes in the Error Log so you can review them later.
4. **Analyze:** Check the **Dashboard** for your overall progress and the **Analytics** page for your adherence (are you on time?) and confidence distribution.
5. **Export/Backup:** Because data is local, go to **Settings** and use the **Full JSON Backup** or **CSV Export** to keep a safe copy or move your progress to another device.

---

## ✨ Key Features

- **Sub-Task Granularity:** Don't just mark a day as "Done." Track exactly which 25-minute task you finished.
- **Local-First Privacy:** No backend, no cookies, no tracking scripts. Everything is saved locally in your browser.
- **Auto-Timeline & Heatmap:** See your 121-day journey at a glance. Red means skipped, green means done.
- **Error Log Aggregation:** The **Errors** tab automatically pulls every mistake you log, so you can do weekly spaced-repetition reviews.
- **Strict CSV Import:** Use the built-in **AI Prompt Generator** (found on the Import Rules page) to generate a brand new plan or convert your existing JSON/CSV into Preptrix's exact format, then import it instantly.

---

## 🤖 Bring Your Own Plan

You aren't locked into the default SDE-2 curriculum. 
If you want to build a 30-day Kubernetes sprint, a 60-day AI Engineering deep dive, or a Frontend roadmap:
1. Go to the **Import Rules** page.
2. Copy our engineered AI Prompt.
3. Paste it into ChatGPT/Claude, fill in your custom goals, and let it generate the CSV.
4. Go to **Settings** and import the file.

---

## 🔒 Privacy & Data

Preptrix does not have a backend database. There are no analytics scripts, no cookies, and no external database calls. Everything you type is serialized and stored locally in your browser's IndexedDB. 

*Note: If you clear your browser data/cache, you will lose your progress. Please use the JSON Backup feature in Settings regularly.*

---

## 💻 For Developers (Self-Hosting / Contributing)

If you want to run this locally, fork it, or contribute:

### Tech Stack
- React 18 + TypeScript + Vite
- Tailwind CSS v4
- Dexie.js (IndexedDB wrapper)
- PapaParse (Strict CSV validation)
- Recharts

### Local Setup
Clone the repository and install dependencies:

    git clone https://github.com/yourusername/preptrix.git
    cd preptrix
    npm install
    npm run dev

*Note: The project uses a `.npmrc` file with `legacy-peer-deps=true` to ensure dependency resolution works smoothly across environments.*

### Deployment
The app is designed for [Vercel](https://vercel.com). It includes a `vercel.json` file for SPA routing. Simply import the GitHub repo into Vercel and click deploy.

## 📝 License
This project is open-source and available under the [MIT License](LICENSE).
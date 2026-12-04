# 🦁 Scar AI

**Your intelligent AI companion for PDFs, webpages and forms.**

Scar AI is an AI-powered Chrome extension designed to help users understand documents, analyse webpage content and simplify online form completion using Google's Gemini AI.

## ✨ Features

### 📄 PDF Intelligence
- Upload and analyse PDF documents.
- Ask questions about document content.
- Get AI-generated answers grounded in the uploaded document.

### 🌐 Screen Intelligence
- Analyse the currently active webpage.
- Extract relevant webpage content.
- Ask questions about the page using AI.

### 📝 Smart Form Assistance
- Detect form fields on supported webpages.
- Generate context-aware answers using a user profile.
- Review and edit suggested answers.
- Autofill approved answers into supported form fields.
- Manual review and submission remain under user control.

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Browser Extension | Chrome Extension Manifest V3 |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| AI | Google Gemini API |
| PDF Processing | pdf-parse |
| File Uploads | Multer |
| API Communication | REST APIs |

## 🏗️ Architecture

```text
Chrome Extension
       |
       v
Extension Interface
       |
       v
Background Service Worker
       |
       v
Node.js + Express Backend
       |
       +------ PDF Processing
       |
       +------ Webpage Analysis
       |
       +------ Form Detection
       |
       +------ Gemini AI
       |
       v
AI-generated Responses
       |
       v
Review and Autofill
```

## 🚀 Getting Started

### Prerequisites

- Node.js and npm
- Google Gemini API key
- Google Chrome
- Git

### 1. Clone the repository

```bash
git clone https://github.com/atharvasuman/scar-ai.git
cd scar-ai
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the backend folder:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
```

Never commit your actual API key.

### 4. Start the backend

Use the start script configured in `backend/package.json`, for example:

```bash
npm start
```

The backend is configured to run locally at:

```text
http://localhost:5000
```

### 5. Load the Chrome extension

1. Open `chrome://extensions/`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select the `extension` folder.
5. Open a webpage and launch Scar AI.

## 📁 Project Structure

```text
scar-ai/
│
├── backend/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── extension/
│   ├── manifest.json
│   ├── background.js
│   ├── popup.html
│   ├── popup.js
│   └── style.css
│
├── .gitignore
├── package.json
└── README.md
```

## 🔮 Future Roadmap

- Real-time screen and video understanding.
- Multimodal AI-powered browser assistance.
- Advanced browser automation.
- User accounts and personalised profiles.
- Usage-based credits and subscription plans.

## 🎓 Academic Project

**Project Title:** Chat With Your PDF: An Intelligent Retrieval-Augmented Generation (RAG) Q&A System.

Scar AI expands this academic foundation into a browser-based AI assistant.

## 👨‍💻 Developer

**Atharva Kumar Suman**

GitHub: [@atharvasuman](https://github.com/atharvasuman)
LinkedIN: [@atharvasuman](https://www.linkedin.com/in/atharva-kumar-suman-a5b599213/)

---

*Built with curiosity, AI and a vision to make browsing smarter.* 🦁
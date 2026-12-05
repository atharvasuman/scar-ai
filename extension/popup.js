
const API = "http://localhost:5000/api";

const $ = (id) => document.getElementById(id);

let selectedFile = null;
let currentPageContext = null;

let uploadedFormProfile = false;

// Upload a profile document for Form Assistant
$("formProfileFile").addEventListener("change", async (event) => {
  const file = event.target.files[0];

  if (!file) return;

  const status = $("formProfileStatus");
  const formData = new FormData();

  formData.append("document", file);

  uploadedFormProfile = false;
  status.textContent = `Uploading ${file.name}...`;

  try {
    const response = await fetch(`${API}/forms/upload-profile`, {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Document upload failed.");
    }

    uploadedFormProfile = true;
    status.textContent = `Profile loaded: ${data.filename}`;

  } catch (error) {
    status.textContent = error.message;
  }
});

// ==========================================
// MARKDOWN RENDERER
// ==========================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatInline(text) {
  let safe = escapeHTML(text);

  // Inline code
  safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Bold
  safe = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  safe = safe.replace(/__(.+?)__/g, "<strong>$1</strong>");

  // Italic
  safe = safe.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  safe = safe.replace(/_([^_]+)_/g, "<em>$1</em>");

  // Safe HTTP/HTTPS links
  safe = safe.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );

  return safe;
}

function renderMarkdown(element, markdown) {
  if (!element) return;

  const lines = String(markdown || "").replace(/\r/g, "").split("\n");
  const output = [];

  let inList = false;
  let listType = "";
  let inCode = false;
  let codeLines = [];

  function closeList() {
    if (inList) {
      output.push(listType === "ol" ? "</ol>" : "</ul>");
      inList = false;
      listType = "";
    }
  }

  function closeCode() {
    output.push(
      `<pre><code>${escapeHTML(codeLines.join("\n"))}</code></pre>`
    );
    codeLines = [];
    inCode = false;
  }

  for (const line of lines) {
    const trimmed = line.trim();

    // Code blocks
    if (trimmed.startsWith("```")) {
      closeList();

      if (inCode) {
        closeCode();
      } else {
        inCode = true;
        codeLines = [];
      }

      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    // Empty lines
    if (!trimmed) {
      closeList();
      continue;
    }

    // Horizontal divider
    if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      closeList();
      output.push("<hr>");
      continue;
    }

    // Headings
    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);

    if (heading) {
      closeList();

      const level = heading[1].length;
      output.push(
        `<h${level}>${formatInline(heading[2])}</h${level}>`
      );
      continue;
    }

    // Blockquotes
    if (trimmed.startsWith("&gt;")) {
      closeList();
      output.push(
        `<blockquote>${formatInline(trimmed.replace(/^&gt;\s?/, ""))}</blockquote>`
      );
      continue;
    }

    // Unordered lists
    const unordered = trimmed.match(/^[-*+]\s+(.+)$/);

    if (unordered) {
      if (!inList || listType !== "ul") {
        closeList();
        output.push("<ul>");
        inList = true;
        listType = "ul";
      }

      output.push(`<li>${formatInline(unordered[1])}</li>`);
      continue;
    }

    // Ordered lists
    const ordered = trimmed.match(/^\d+[.)]\s+(.+)$/);

    if (ordered) {
      if (!inList || listType !== "ol") {
        closeList();
        output.push("<ol>");
        inList = true;
        listType = "ol";
      }

      output.push(`<li>${formatInline(ordered[1])}</li>`);
      continue;
    }

    // Normal paragraphs
    closeList();
    output.push(`<p>${formatInline(trimmed)}</p>`);
  }

  closeList();

  if (inCode) {
    closeCode();
  }

  element.innerHTML = output.join("");
}

// ==========================================
// TAB SWITCHING
// ==========================================

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab =>
      tab.classList.remove("active")
    );

    button.classList.add("active");

    $("pdfPanel").classList.toggle(
      "hidden", button.dataset.mode !== "pdf"
    );

    $("screenPanel").classList.toggle(
      "hidden", button.dataset.mode !== "screen"
    );
  });
});

// ==========================================
// PDF MODE
// ==========================================

$("pdfFile").addEventListener("change", event => {
  selectedFile = event.target.files[0];

  $("fileName").textContent = selectedFile
    ? selectedFile.name
    : "PDF files up to 10 MB";
});

$("uploadBtn").addEventListener("click", async () => {
  if (!selectedFile) {
    $("uploadStatus").textContent = "Please select a PDF first.";
    return;
  }

  const button = $("uploadBtn");
  const formData = new FormData();

  formData.append("pdf", selectedFile);

  button.disabled = true;
  button.textContent = "Uploading...";
  $("uploadStatus").textContent = "Processing your PDF...";

  try {
    const response = await fetch(`${API}/upload`, {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "PDF upload failed.");
    }

    $("uploadStatus").textContent =
      `Uploaded successfully! ${data.pages} pages, ${data.chunks} chunks.`;

  } catch (error) {
    $("uploadStatus").textContent = error.message;
  } finally {
    button.disabled = false;
    button.innerHTML = "Upload PDF <span>→</span>";
  }
});

$("askPdfBtn").addEventListener("click", async () => {
  const question = $("pdfQuestion").value.trim();

  if (!question) {
    renderMarkdown($("pdfAnswer"), "Please enter a question first.");
    return;
  }

  const button = $("askPdfBtn");

  button.disabled = true;
  button.textContent = "Thinking...";
  renderMarkdown($("pdfAnswer"), "Scar AI is thinking...");

  try {
    const response = await fetch(`${API}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not answer your question.");
    }

    const answer = data.answer || "No answer was returned.";

    const sources = (data.sources || []).map(source =>
      `**Chunk ${source.chunk}:** ${source.excerpt}`
    ).join("\n\n");

    renderMarkdown(
      $("pdfAnswer"),
      answer + (sources ? "\n\n---\n**Sources**\n\n" + sources : "")
    );

  } catch (error) {
    renderMarkdown($("pdfAnswer"), `**Error:** ${error.message}`);
  } finally {
    button.disabled = false;
    button.innerHTML = "Ask Scar AI <span>→</span>";
  }
});

// ==========================================
// SCREEN MODE — BACKGROUND CONNECTION
// ==========================================

async function getPageContext() {
  const result = await chrome.runtime.sendMessage({
    type: "GET_PAGE_CONTEXT"
  });

  if (!result || !result.success) {
    throw new Error(
      result?.error || "Could not read the active webpage."
    );
  }

  return result;
}

// ==========================================
// SCREEN MODE — READ PAGE
// ==========================================

$("analyzeBtn").addEventListener("click", async () => {
  const button = $("analyzeBtn");

  button.disabled = true;
  button.textContent = "Reading webpage...";

  $("screenStatus").textContent = "Analyzing current webpage...";
  renderMarkdown($("screenAnswer"), "Reading page content...");

  try {
    currentPageContext = await getPageContext();

    if (!currentPageContext.content.trim()) {
      throw new Error("No readable webpage content found.");
    }

    $("screenStatus").textContent =
      `Ready: ${currentPageContext.title}`;

    renderMarkdown(
      $("screenAnswer"),
      `**Successfully read: ${currentPageContext.title}**\n\nYou can now ask questions about this webpage.`
    );

  } catch (error) {
    currentPageContext = null;
    $("screenStatus").textContent = "Unable to read page.";

    renderMarkdown(
      $("screenAnswer"),
      `**Unable to read webpage**\n\n${error.message}`
    );

  } finally {
    button.disabled = false;
    button.innerHTML = "Read Current Page <span>→</span>";
  }
});

// ==========================================
// SCREEN MODE — ASK QUESTIONS
// ==========================================

$("askScreenBtn").addEventListener("click", async () => {
  const question = $("screenQuestion").value.trim();

  if (!question) {
    renderMarkdown($("screenAnswer"), "Please enter a question.");
    return;
  }

  const button = $("askScreenBtn");

  button.disabled = true;
  button.textContent = "Thinking...";

  renderMarkdown($("screenAnswer"), "Scar AI is thinking...");

  try {
    if (!currentPageContext) {
      currentPageContext = await getPageContext();
    }

    const response = await fetch(`${API}/screen`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: currentPageContext.title,
        url: currentPageContext.tab.url,
        content: currentPageContext.content,
        question
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not generate an answer.");
    }

    renderMarkdown(
      $("screenAnswer"),
      data.answer || "No answer was returned."
    );

    $("screenStatus").textContent = "Answer generated successfully.";

  } catch (error) {
    renderMarkdown(
      $("screenAnswer"),
      `**Error:** ${error.message}`
    );

    $("screenStatus").textContent = "Something went wrong.";

  } finally {
    button.disabled = false;
    button.innerHTML = "Ask Scar AI <span>→</span>";
  }
});

// ==========================================
// FORM MODE — DETECT FIELDS
// ==========================================

$("formsBtn").addEventListener("click", async () => {
  const button = $("formsBtn");

  button.disabled = true;
  button.textContent = "Analyzing...";

  $("formAnswer").classList.remove("hidden");
  renderMarkdown($("formAnswer"), "Analyzing form fields...");

  try {
    const page = await getPageContext();

    const response = await fetch(`${API}/forms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fields: page.fields })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Form detection failed.");
    }

    const result = data.fields || [];

    if (!result.length) {
      renderMarkdown($("formAnswer"), "No form fields found.");
      return;
    }

    const report = result.map((field, index) =>
      `### ${index + 1}. ${field.question || field.label}\n` +
      `- **Type:** ${field.isFileUpload ? "File Upload" : field.type}\n` +
      `- **Required:** ${field.required ? "Yes" : "No"}`
    ).join("\n\n");

    renderMarkdown(
      $("formAnswer"),
      `## Scar AI — Form Analysis\n\n${report}`
    );

  } catch (error) {
    renderMarkdown($("formAnswer"), `**Error:** ${error.message}`);
  } finally {
    button.disabled = false;
    button.textContent = "Detect Form Fields";
  }
});

// ==========================================
// FORM MODE — AI ANSWER SUGGESTIONS
// ==========================================

$("suggestBtn").addEventListener("click", async () => {
  const output = $("suggestionsOutput");
  const button = $("suggestBtn");

  button.disabled = true;
  button.textContent = "Generating answers...";

  renderMarkdown(output, "Scar AI is preparing your answers...");

  try {
    const page = await getPageContext();

    const profile = {
      name: "Atharva Kumar Suman",
      email: "atharvasuman16@gmail.com",
      education: "BE in Computer Science and Engineering, Chitkara University, Himachal Pradesh",
      graduation: "June 2027",
      cgpa: "9.06/10",
      skills: [
        "C++", "Java", "Python", "JavaScript",
        "HTML", "CSS", "React", "Node.js",
        "Express.js", "MongoDB"
      ],
      projects: [
        {
          name: "Scar AI",
          description: "A Chrome extension with PDF question answering, webpage Screen Mode and Google Forms field detection, using Node.js, Express and Gemini."
        },
        {
          name: "NGO Data Scraper",
          description: "A Python-based web scraping project using Playwright and BeautifulSoup to collect NGO information."
        },
        {
          name: "Portfolio Website",
          description: "A personal portfolio built with React, Vite, Tailwind CSS and Framer Motion, with a Node.js backend."
        }
      ],
      experience: "Inside Sales Intern at BeeHyv Software Solutions, working on lead research, outreach and NGO database building."
    };

    const response = await fetch(`${API}/suggest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
  uploadedFormProfile
    ? {
        fields: page.fields,
        useUploadedProfile: true
      }
    : {
        fields: page.fields,
        profile
      }
)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not generate suggestions.");
    }

    output.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "SCAR AI — SUGGESTED ANSWERS";
    output.appendChild(heading);

    (data.suggestions || []).forEach((item, index) => {
      const card = document.createElement("div");
      card.className = "suggestion-card";

      const question = document.createElement("p");
      question.textContent = `${index + 1}. ${item.question}`;

      const answer = document.createElement("textarea");
      answer.value = item.answer || "";
      answer.dataset.fieldId = item.id;
      answer.placeholder = item.note || "Add your answer here...";

      card.appendChild(question);
      card.appendChild(answer);

      if (item.needsUserInput || item.note) {
        const note = document.createElement("small");
        note.textContent = item.note || "Please review this answer.";
        card.appendChild(note);
      }

      output.appendChild(card);
    });


    const autofillBtn = document.createElement("button");
    autofillBtn.className = "primary";
    autofillBtn.textContent = "Autofill Approved Answers →";

    autofillBtn.addEventListener("click", async () => {
      const approvedAnswers = Array.from(
        output.querySelectorAll("textarea[data-field-id]")
      ).map(textarea => ({
        id: Number(textarea.dataset.fieldId),
        answer: textarea.value.trim()
      })).filter(item => item.answer);

      if (!approvedAnswers.length) {
        alert("No answers available to autofill.");
        return;
      }

      autofillBtn.disabled = true;
      autofillBtn.textContent = "Filling form...";

      try {
        const result = await chrome.runtime.sendMessage({
          type: "FILL_FORM_FIELDS",
          answers: approvedAnswers
        });

        if (!result?.success) {
          throw new Error(result?.error || "Autofill failed.");
        }

        alert(
          `Scar AI filled ${result.filled} field(s). ` +
          `${result.skipped} field(s) were skipped.`
        );

      } catch (error) {
        alert("Autofill error: " + error.message);
      } finally {
        autofillBtn.disabled = false;
        autofillBtn.textContent = "Autofill Approved Answers →";
      }
    });

    output.appendChild(autofillBtn);


    if (!data.suggestions?.length) {
      renderMarkdown(output, "No suggestions were returned.");
    }

  } catch (error) {
    renderMarkdown(output, `**Error:** ${error.message}`);
  } finally {
    button.disabled = false;
    button.innerHTML = "Generate AI Answers <span>✦</span>";
  }
});

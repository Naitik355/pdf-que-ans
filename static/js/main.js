// DocuTalk AI - Frontend Client Logic

let isFileSelected = false;

document.addEventListener('DOMContentLoaded', () => {
  // Configure Marked Options if available
  if (typeof marked !== 'undefined') {
    marked.setOptions({
      gfm: true,
      breaks: true
    });
  }

  // Drag & Drop Event Setup
  const dropzone = document.getElementById('dropzone');
  if (dropzone) {
    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('dragover');
      }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('dragover');
      }, false);
    });

    dropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files.length > 0) {
        document.getElementById('pdf').files = files;
        updateFileInfo(files[0]);
      }
    });
  }
});

function handleFileSelect(event) {
  const file = event.target.files[0];
  if (file) {
    updateFileInfo(file);
  }
}

function updateFileInfo(file) {
  if (!file) return;
  document.getElementById('fileName').innerText = file.name;
  document.getElementById('fileSize').innerText = (file.size / 1024 / 1024).toFixed(2) + ' MB';
  document.getElementById('fileInfo').style.display = 'flex';
  document.getElementById('uploadBtn').disabled = false;
  document.getElementById('uploadStatus').innerHTML = '';
  isFileSelected = true;
}

async function uploadPDF() {
  const fileInput = document.getElementById("pdf");
  const file = fileInput.files[0];

  if (!file) {
    showStatus("Please select a PDF file first.", "error");
    return;
  }

  const uploadBtn = document.getElementById("uploadBtn");
  uploadBtn.disabled = true;
  showStatus("Uploading & vectorizing document...", "loading");

  const formData = new FormData();
  formData.append("pdf", file);

  try {
    const response = await fetch("/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (response.ok) {
      const msg = data.message || data.Message || "PDF uploaded and indexed successfully!";
      showStatus(msg, "success");
      
      // Update Active Document Badge
      document.getElementById("activeDocName").innerText = file.name;
      document.getElementById("activeDocStatus").innerText = "Ready for querying";
    } else {
      const errorMsg = data.error || "Failed to upload PDF.";
      showStatus(errorMsg, "error");
      uploadBtn.disabled = false;
    }
  } catch (err) {
    console.error(err);
    showStatus("Error uploading file to server.", "error");
    uploadBtn.disabled = false;
  }
}

function showStatus(text, type) {
  const statusEl = document.getElementById("uploadStatus");
  if (statusEl) {
    statusEl.className = `status-${type}`;
    statusEl.innerHTML = text;
  }
}

function handleKeyDown(event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    askQuestion();
  }
}

function usePrompt(promptText) {
  const questionInput = document.getElementById("question");
  if (questionInput) {
    questionInput.value = promptText;
    askQuestion();
  }
}

function clearChat() {
  const chatBox = document.getElementById("chatBox");
  if (chatBox) {
    chatBox.innerHTML = `
      <div class="empty-state" id="emptyState">
        <div class="empty-icon">
          <svg width="32" height="32" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/>
          </svg>
        </div>
        <div class="empty-title">Ask your document anything</div>
        <div class="empty-desc">
          Upload a PDF document on the left, then ask questions to get context-aware answers extracted straight from your content.
        </div>
        <div class="suggested-prompts">
          <span class="prompt-chip" onclick="usePrompt('Summarize the main points of this document')">"Summarize main points"</span>
          <span class="prompt-chip" onclick="usePrompt('What are the key conclusions?')">"What are key conclusions?"</span>
          <span class="prompt-chip" onclick="usePrompt('Extract the most important facts')">"Extract key facts"</span>
        </div>
      </div>
    `;
  }
}

async function askQuestion() {
  const questionInput = document.getElementById("question");
  const question = questionInput.value.trim();

  if (question === "") return;

  // Remove empty state if present
  const emptyState = document.getElementById("emptyState");
  if (emptyState) {
    emptyState.remove();
  }

  const chatBox = document.getElementById("chatBox");

  // Render User Message
  const userMsgHTML = `
    <div class="message-wrapper message-user">
      <span class="message-header-label" style="text-align: right;">You</span>
      <div class="user-bubble">${escapeHTML(question)}</div>
    </div>
  `;
  chatBox.insertAdjacentHTML('beforeend', userMsgHTML);

  // Clear Input
  questionInput.value = "";

  // Render Thinking Indicator
  const thinkingId = "thinking-" + Date.now();
  const thinkingHTML = `
    <div class="message-wrapper message-ai" id="${thinkingId}">
      <span class="message-header-label">DocuTalk AI</span>
      <div class="ai-bubble thinking-bubble">
        <div class="dot"></div>
        <div class="dot"></div>
        <div class="dot"></div>
      </div>
    </div>
  `;
  chatBox.insertAdjacentHTML('beforeend', thinkingHTML);
  scrollToBottom();

  try {
    const response = await fetch("/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question }),
    });

    const data = await response.json();

    // Remove thinking indicator
    const thinkingEl = document.getElementById(thinkingId);
    if (thinkingEl) thinkingEl.remove();

    const answerText = data.answer || "No response generated.";

    // Render AI Message with Markdown rendering
    const aiMsgHTML = `
      <div class="message-wrapper message-ai">
        <span class="message-header-label">DocuTalk AI</span>
        <div class="ai-bubble">
          <div class="markdown-body">${formatAnswer(answerText)}</div>
        </div>
      </div>
    `;
    chatBox.insertAdjacentHTML('beforeend', aiMsgHTML);
    scrollToBottom();

  } catch (err) {
    console.error(err);
    const thinkingEl = document.getElementById(thinkingId);
    if (thinkingEl) thinkingEl.remove();

    const errorHTML = `
      <div class="message-wrapper message-ai">
        <span class="message-header-label">DocuTalk AI</span>
        <div class="ai-bubble" style="border-left-color: #f87171;">
          <p style="color: #f87171;">Sorry, an error occurred while connecting to the AI assistant.</p>
        </div>
      </div>
    `;
    chatBox.insertAdjacentHTML('beforeend', errorHTML);
    scrollToBottom();
  }
}

function scrollToBottom() {
  const chatBox = document.getElementById("chatBox");
  if (chatBox) {
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

function formatAnswer(text) {
  if (typeof marked !== 'undefined') {
    return marked.parse(text);
  }
  // Fallback if marked library is not available
  let formatted = escapeHTML(text);
  formatted = formatted.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>');
  return `<p>${formatted}</p>`;
}

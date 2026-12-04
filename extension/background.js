
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({
    openPanelOnActionClick: true
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "GET_PAGE_CONTEXT") {
    return;
  }

  (async () => {
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        lastFocusedWindow: true
      });

      if (!tab?.id || !/^https?:\/\//i.test(tab.url || "")) {
        throw new Error("Open a normal HTTPS webpage first.");
      }

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const content = document.body?.innerText || "";

          const fields = Array.from(
            document.querySelectorAll('[role="listitem"]')
          ).map((card, index) => {
            const cardText = card.innerText || "";
            const heading = card.querySelector(
              '.M7eMe, [role="heading"], .HoXoMd'
            );

            const question = heading?.innerText?.trim()
              || cardText.split("\n")[0]?.trim()
              || "";

            if (!question || question.length > 500) return null;

            const isFileUpload =
              Boolean(card.querySelector('input[type="file"]')) ||
              /upload.*file|add file|choose file|supported file/i.test(cardText) ||
              /\bCV\b|\bresume\b/i.test(question);

            const controls = card.querySelectorAll(
              'input:not([type="hidden"]), textarea, select, [contenteditable="true"]'
            );

            let type = "text";

            if (isFileUpload) {
              type = "file";
            } else if ([...controls].some(el => el.tagName === "TEXTAREA")) {
              type = "textarea";
            } else if ([...controls].some(el => el.tagName === "SELECT")) {
              type = "select";
            }

            const required =
              Boolean(card.querySelector(
                '[aria-label*="Required"], [aria-label*="required"]'
              )) || /\*/.test(question);

            return {
              id: index,
              label: question.replace(/\s*\*+\s*$/, "").trim(),
              question: question.replace(/\s*\*+\s*$/, "").trim(),
              type,
              required,
              placeholder: "",
              isFileUpload
            };
          }).filter(Boolean);

          return {
            title: document.title,
            content: content.slice(0, 18000),
            fields
          };
        }
      });

      sendResponse({
        success: true,
        tab: {
          id: tab.id,
          url: tab.url,
          title: tab.title
        },
        ...results[0].result
      });

    } catch (error) {
      sendResponse({
        success: false,
        error: error.message
      });
    }
  })();

  return true;
});


chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "FILL_FORM_FIELDS") return;

  (async () => {
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        lastFocusedWindow: true
      });

      if (!tab?.id || !/^https?:\/\//i.test(tab.url || "")) {
        throw new Error("No active webpage found.");
      }

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        args: [message.answers || []],
        func: (answers) => {
          let filled = 0;
          let skipped = 0;

          answers.forEach(item => {
            const cards = Array.from(
              document.querySelectorAll('[role="listitem"]')
            );

            const card = cards[item.id];

            if (!card || !item.answer) {
              skipped++;
              return;
            }

            // Never attempt to fill file uploads or buttons.
            const control = Array.from(
              card.querySelectorAll(
                'input:not([type="hidden"]), textarea, [contenteditable="true"], [role="textbox"]'
              )
            ).find(el => {
              const type = (el.getAttribute("type") || "").toLowerCase();

              return ![
                "file", "checkbox", "radio", "button",
                "submit", "reset", "password", "hidden"
              ].includes(type) &&
              !el.disabled &&
              !el.readOnly;
            });

            if (!control) {
              skipped++;
              return;
            }

            try {
              control.focus();

              if (control.isContentEditable ||
                  control.getAttribute("contenteditable") === "true") {
                control.textContent = item.answer;
              } else {
                const prototype =
                  control.tagName === "TEXTAREA"
                    ? HTMLTextAreaElement.prototype
                    : HTMLInputElement.prototype;

                const setter = Object.getOwnPropertyDescriptor(
                  prototype,
                  "value"
                )?.set;

                if (setter) {
                  setter.call(control, item.answer);
                } else {
                  control.value = item.answer;
                }
              }

              control.dispatchEvent(
                new Event("input", { bubbles: true })
              );

              control.dispatchEvent(
                new Event("change", { bubbles: true })
              );

              control.blur();
              filled++;

            } catch (error) {
              skipped++;
            }
          });

          return { filled, skipped };
        }
      });

      sendResponse({
        success: true,
        ...results[0].result
      });

    } catch (error) {
      sendResponse({
        success: false,
        error: error.message
      });
    }
  })();

  return true;
});

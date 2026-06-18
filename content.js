// Claude / ChatGPT / Gemini で
//   Enter      → 改行（送信しない）
//   Ctrl+Enter → 送信
// に変更する。

let enabled = true;

// 設定を読み込む（デフォルト: 有効）
chrome.storage.sync.get({ enabled: true }, (r) => {
  enabled = r.enabled;
});
chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled) enabled = changes.enabled.newValue;
});

// キャプチャ段階で横取りして、サイト本体のハンドラより先に処理する
window.addEventListener("keydown", onKeyDown, true);

function onKeyDown(e) {
  if (!enabled) return;
  if (e.key !== "Enter") return;

  // 自分が発火させた合成イベントは素通り（無限ループ防止）
  if (!e.isTrusted) return;

  // 日本語などの IME 変換確定中の Enter は触らない（誤動作・誤送信防止）
  if (e.isComposing || e.keyCode === 229) return;

  const editor = getEditor(e.target);
  if (!editor) return;


  if (e.ctrlKey || e.metaKey) {
    // Ctrl(または Cmd)+Enter → 送信
    e.preventDefault();
    e.stopImmediatePropagation();
    send(editor);
  } else if (!e.shiftKey && !e.altKey) {
    // 修飾キーなしの Enter → 改行を挿入（送信させない）
    e.preventDefault();
    e.stopImmediatePropagation();
    insertNewline(editor);
  }
  // Shift+Enter は元々改行なのでそのまま通す
}

// 入力欄（textarea か contenteditable）を特定する
function getEditor(el) {
  if (!el || !el.closest) return null;
  if (el.tagName === "TEXTAREA") return el;
  return el.closest('[contenteditable="true"], [contenteditable=""]');
}

// 改行を挿入する
function insertNewline(editor) {
  if (editor.tagName === "TEXTAREA") {
    // textarea は文字列を直接編集するのが確実
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const v = editor.value;
    editor.value = v.slice(0, start) + "\n" + v.slice(end);
    editor.selectionStart = editor.selectionEnd = start + 1;
    editor.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  dispatchShiftEnter(editor);
}

// Shift+Enter のキーイベントを発火させる
function dispatchShiftEnter(editor) {
  const target = document.activeElement || editor;
  const opts = {
    key: "Enter",
    code: "Enter",
    keyCode: 13,
    which: 13,
    shiftKey: true,
    bubbles: true,
    cancelable: true
  };
  target.dispatchEvent(new KeyboardEvent("keydown", opts));
  target.dispatchEvent(new KeyboardEvent("keyup", opts));
}

// 送信する（送信ボタンを探してクリック。無ければ Enter を再送出）
function send(editor) {
  const btn = findSendButton();
  if (btn) {
    btn.click();
  } else {
    dispatchPlainEnter(editor);
  }
}

function findSendButton() {
  const selectors = [
    'button[data-testid="send-button"]', // ChatGPT
    'button[aria-label="Send message"]', // Claude
    'button.send-button',                // Gemini
    'button[aria-label*="Send" i]',      // 汎用（英語UI）
    'button[aria-label*="送信" i]'       // 汎用（日本語UI）
  ];
  for (const sel of selectors) {
    for (const b of document.querySelectorAll(sel)) {
      // 表示されていて押せるボタンだけ
      if (!b.disabled && b.offsetParent !== null) return b;
    }
  }
  return null;
}

// 送信ボタンが見つからない場合のフォールバック：素の Enter を発火させる
function dispatchPlainEnter(editor) {
  const opts = {
    key: "Enter",
    code: "Enter",
    keyCode: 13,
    which: 13,
    bubbles: true,
    cancelable: true
  };
  editor.dispatchEvent(new KeyboardEvent("keydown", opts));
  editor.dispatchEvent(new KeyboardEvent("keyup", opts));
}

// トグルの状態を chrome.storage と同期する
const toggle = document.getElementById("toggle");

// 現在の設定を読み込んで反映（デフォルト: 有効）
chrome.storage.sync.get({ enabled: true }, (r) => {
  toggle.checked = r.enabled;
});

// 切り替えたら保存（content.js が onChanged で即時反映する）
toggle.addEventListener("change", () => {
  chrome.storage.sync.set({ enabled: toggle.checked });
});

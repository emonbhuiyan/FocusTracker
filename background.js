let sessionStartTime = null;
let isFocused = true;
let isIdle = false;

chrome.idle.setDetectionInterval(300);

chrome.windows.getCurrent((window) => {
  isFocused = window.focused;
  updateTrackingState();
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  isFocused = (windowId !== chrome.windows.WINDOW_ID_NONE);
  updateTrackingState();
});

chrome.idle.onStateChanged.addListener((newState) => {
  isIdle = (newState !== 'active');
  updateTrackingState();
});

function getTodayString() {
  const tzoffset = (new Date()).getTimezoneOffset() * 60000;
  return (new Date(Date.now() - tzoffset)).toISOString().split('T')[0];
}

function updateTrackingState() {
  const shouldTrack = isFocused && !isIdle;

  if (shouldTrack && !sessionStartTime) {
    sessionStartTime = Date.now();
    chrome.storage.local.set({ isTracking: true, sessionStartTime });
  } else if (!shouldTrack && sessionStartTime) {
    const elapsedMs = Date.now() - sessionStartTime;
    commitTime(elapsedMs);
    sessionStartTime = null;
    chrome.storage.local.set({ isTracking: false, sessionStartTime: null });
  }
}

function commitTime(elapsedMs) {
  const today = getTodayString();
  chrome.storage.local.get(['dailyData'], (res) => {
    let data = res.dailyData || {};
    if (!data[today]) data[today] = { totalTimeMs: 0, logs: [] };
    
    data[today].totalTimeMs += elapsedMs;
    chrome.storage.local.set({ dailyData: data });
  });
}

chrome.alarms.create("logTabAlarm", { periodInMinutes: 10 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "logTabAlarm" && isFocused && !isIdle) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length > 0) logActivity(tabs[0].title);
    });
  }
});

function logActivity(title) {
  const today = getTodayString();
  chrome.storage.local.get(['dailyData'], (res) => {
    let data = res.dailyData || {};
    if (!data[today]) data[today] = { totalTimeMs: 0, logs: [] };
    
    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    data[today].logs.push({ time: timeString, title: title });
    chrome.storage.local.set({ dailyData: data });
  });
}
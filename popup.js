// Time formatting math
function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

// Get user's local "today" string formatted as YYYY-MM-DD
const tzoffset = (new Date()).getTimezoneOffset() * 60000;
const todayStr = (new Date(Date.now() - tzoffset)).toISOString().split('T')[0];

// Set the CSV date picker to default to today
document.getElementById('csv-date').value = todayStr;

// Navigation Logic
const mainView = document.getElementById('main-view');
const summaryView = document.getElementById('summary-view');
const detailView = document.getElementById('detail-view');
const manageView = document.getElementById('manage-view');

function hideAllViews() {
  mainView.classList.add('hidden');
  summaryView.classList.add('hidden');
  detailView.classList.add('hidden');
  manageView.classList.add('hidden');
}

document.getElementById('view-summary-btn').addEventListener('click', () => {
  hideAllViews();
  summaryView.classList.remove('hidden');
});
document.getElementById('back-to-main-btn').addEventListener('click', () => {
  hideAllViews();
  mainView.classList.remove('hidden');
});
document.getElementById('back-to-summary-btn').addEventListener('click', () => {
  hideAllViews();
  summaryView.classList.remove('hidden');
});
document.getElementById('options-link').addEventListener('click', () => {
  hideAllViews();
  manageView.classList.remove('hidden');
});
document.getElementById('back-to-main-from-manage-btn').addEventListener('click', () => {
  hideAllViews();
  mainView.classList.remove('hidden');
});

// Main Update Loop
function updateDisplay() {
  chrome.storage.local.get(['dailyData', 'isTracking', 'sessionStartTime'], (res) => {
    const data = res.dailyData || {};
    
    // 1. Update Main Timer
    let todayMs = (data[todayStr] && data[todayStr].totalTimeMs) ? data[todayStr].totalTimeMs : 0;
    
    const statusEl = document.getElementById('status-text');
    if (res.isTracking && res.sessionStartTime) {
      todayMs += (Date.now() - res.sessionStartTime);
      statusEl.textContent = 'Tracking Active';
      statusEl.style.color = '#16a34a'; 
    } else {
      statusEl.textContent = 'Paused (Idle/Unfocused)';
      statusEl.style.color = '#cca300'; 
    }
    
    document.getElementById('time-display').textContent = formatTime(todayMs);

    // 2. Update the Summary List
    const daysList = document.getElementById('days-list');
    daysList.innerHTML = '';
    
    const dates = Object.keys(data).sort((a, b) => new Date(b) - new Date(a));
    
    if (dates.length === 0) {
      daysList.innerHTML = '<p style="font-size:12px; color:#666;">No activity recorded yet.</p>';
    } else {
      dates.forEach(date => {
        let activeMs = data[date].totalTimeMs || 0;
        if (date === todayStr && res.isTracking && res.sessionStartTime) {
          activeMs += (Date.now() - res.sessionStartTime);
        }
        
        const row = document.createElement('div');
        row.className = 'day-row';
        row.innerHTML = `<span style="font-weight:bold;">${date}</span><span style="color:#555;">${formatTime(activeMs)}</span>`;
        
        row.addEventListener('click', () => showDetails(date, data[date].logs));
        daysList.appendChild(row);
      });
    }
  });
}

// Show specific day's logs
function showDetails(date, logs) {
  hideAllViews();
  detailView.classList.remove('hidden');
  document.getElementById('detail-title').textContent = `Logs for ${date}`;
  
  const logsContainer = document.getElementById('detail-logs');
  logsContainer.innerHTML = '';
  
  if (!logs || logs.length === 0) {
    logsContainer.innerHTML = '<p style="font-size:12px;">No 10-minute logs for this day.</p>';
  } else {
    logs.forEach(log => {
      const div = document.createElement('div');
      div.className = 'log-item';
      div.innerHTML = `<span class="log-time">[${log.time}]</span> ${log.title}`;
      logsContainer.appendChild(div);
    });
  }
}

// CSV Export Logic
document.getElementById('export-csv-btn').addEventListener('click', () => {
  const selectedDate = document.getElementById('csv-date').value;
  
  chrome.storage.local.get(['dailyData'], (res) => {
    const data = res.dailyData || {};
    const dayData = data[selectedDate];

    if (!dayData || !dayData.logs || dayData.logs.length === 0) {
      alert(`No activity logs found for ${selectedDate}.`);
      return;
    }

    let csvContent = "Time,Active Tab Title\n";
    
    dayData.logs.forEach(row => {
      const safeTitle = row.title.replace(/"/g, '""');
      csvContent += `"${row.time}","${safeTitle}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `FocusTracker_Log_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });
});

// JSON Export Logic
document.getElementById('export-json-btn').addEventListener('click', () => {
  chrome.storage.local.get(null, (allData) => {
    const jsonString = JSON.stringify(allData, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `FocusTracker_Backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  });
});

// JSON Import Logic
document.getElementById('import-json-btn').addEventListener('click', () => {
  const fileInput = document.getElementById('import-file');
  if (fileInput.files.length === 0) {
    alert("Please select a JSON file first.");
    return;
  }

  const file = fileInput.files[0];
  const reader = new FileReader();

  reader.onload = (event) => {
    try {
      const importedData = JSON.parse(event.target.result);
      chrome.storage.local.clear(() => {
        chrome.storage.local.set(importedData, () => {
          alert("Data imported successfully! The timer will now update.");
          hideAllViews();
          mainView.classList.remove('hidden');
          updateDisplay();
        });
      });
    } catch (e) {
      alert("Invalid JSON file. Make sure you are uploading a valid FocusTracker backup.");
    }
  };

  reader.readAsText(file);
});

// Run immediately and loop every second
updateDisplay();
setInterval(updateDisplay, 1000);
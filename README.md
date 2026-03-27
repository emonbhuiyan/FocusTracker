# FocusTracker

A strict, privacy-focused time tracking extension for Google Chrome. 

FocusTracker doesn't just measure how long your browser is open. It measures actual, active engagement. If you click away to another application, or if your computer sits idle for 5 minutes, the timer stops. Your data stays entirely local—no accounts, no servers, no subscriptions.

## Features

* **Strict Focus Tracking:** Uses Chrome's `windows.onFocusChanged` and `idle` APIs to only count time when you are actively working inside the browser.
* **10-Minute Activity Logs:** Automatically logs the title of your active tab every 10 minutes to help you audit your workflow.
* **Date-Wise CSV Export:** Select any date from the built-in calendar and instantly download a CSV of your tab logs for that day.
* **Total Data Control:** Export your entire history as a raw JSON backup, and import it later to restore your data on a new machine.
* **Zero Overhead:** Built with Vanilla JavaScript and Manifest V3. Completely offline.

## Installation (Developer Mode)

Since this extension is not currently in the Chrome Web Store, you can install it locally:

1. Clone or download this repository to your local machine.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** via the toggle switch in the top right corner.
4. Click the **Load unpacked** button in the top left.
5. Select the `FocusTracker` directory.
6. Pin the extension to your toolbar for easy access.

## File Structure

* `manifest.json`: Extension configuration and permissions.
* `background.js`: Service worker handling state, alarms, and local storage logic.
* `popup.html` / `popup.js`: The user interface and data visualization logic.
* `icons/`: Contains the 16x16, 48x48, and 128x128 PNG assets.

## Permissions Justification

* `storage`: Required to save tracking history locally.
* `idle`: Required to pause the timer when the machine is inactive for 5 minutes.
* `tabs`: Required to read the title of the active tab for the 10-minute log.
* `alarms`: Required to trigger the background logging event efficiently.

## License
MIT License
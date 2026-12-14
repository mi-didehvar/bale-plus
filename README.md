# Bale Plus (بله پلاس)

Bale Plus is a Firefox extension that lets you hide chats and add shortcuts to the navigation bar on Bale Web. Its settings are stored locally, and you can export or restore them from the extension popup.

## Soft deleting the messages

Bale Plus hides chats from the chat list without deleting their messages. To hide a chat, open the extension popup, select **انتخاب گفتگو برای مخفی کردن**, and click the chat. Press Escape to cancel.

Select **چت‌های مخفی** in the navigation bar to view hidden chats. Click a chat to open it, or right-click it and select **بازگردانی** to return it to the chat list. Turning off the extension from its popup shows hidden chats again; turning it back on hides them again.

## Adding shortcuts

Select **افزودن شورت کات** in the navigation bar and enter a title, a website URL, and an optional icon URL. Your shortcuts appear in the navigation bar and open in a new tab. Use the delete button on a shortcut to remove it.

## Installation

1. Download or clone this repository to your computer.
2. Open Firefox and go to `about:debugging`.
3. Select **This Firefox**, then **Load Temporary Add-on**.
4. Select the repository's `manifest.json` file.
5. Open `https://web.bale.ai/` and start using Bale Plus.

## Coming features

- Publish on Mozilla Add-ons.
- Add favorite chats.
- Add quick responses.

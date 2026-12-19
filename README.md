# Bale Plus (بله پلاس)

Bale Plus is a Firefox extension that lets you hide chats and add shortcuts to the navigation bar on Bale Web. Its settings are stored locally, and you can export or restore them from the extension popup.

## Soft deleting the messages

Bale Plus hides chats from the chat list without deleting their messages. To hide a chat, open the extension popup, select **انتخاب گفتگو برای مخفی کردن**, and click the chat. Press Escape to cancel.

Select **چت‌های مخفی** in the navigation bar to view hidden chats. Click a chat to open it, or right-click it and select **بازگردانی** to return it to the chat list. Turning off the extension from its popup shows hidden chats again; turning it back on hides them again.

## Adding shortcuts

Select **افزودن شورت کات** in the navigation bar and enter a title, a website URL, and an optional icon URL. Your shortcuts appear in the navigation bar and open in a new tab. Use the delete button on a shortcut to remove it.

## AI writing

Select the sparkle icon in the message composer, then use the gear to open a settings window and configure an OpenAI-compatible API base URL (for example `https://api.openai.com/v1`), API key, and model. Grant access to the configured service when prompted. Enter a request and select the generate button to append the response to your current draft. Generation can be cancelled or stopped by closing the dialog. Settings, including the API key, are stored locally in extension storage. The prompt is sent to the configured service.

## Installation

Install [Bale Plus from Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/bale-plus/).

## Changes in 1.0.0

- Added AI-assisted writing in the message composer using a configurable OpenAI-compatible service.

## Coming features

- Add favorite chats.
- Add quick responses.

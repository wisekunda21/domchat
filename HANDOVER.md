# DomChat handover (22 Dec 2026)
Give this file and the zip to any new chat.

Owner: Wisdom, not a developer. Simple steps, complete files only, never ask for keys in chat.
Goal: messaging and video app, "Dom" name, free hosting, works from iPhone 7 (iOS 15.8) upward, no lag.

Stack: GitHub Pages + Supabase. Later: Cloudflare R2 (media), LiveKit (calls), Brevo (email).

Built, not yet tested live: email sign-up and reset, usernames, friend requests, live text chat (latest 50), installable.

22 Dec update: Instagram and Twitter style look, light and dark switch, text posts and likes (run posts.sql once, after setup.sql). Brevo not yet connected.

Added: comments, tic-tac-toe with friends (run extras.sql after posts.sql). Untested with real Supabase.

Added: DOM Mirror as mirror.html, using the DomChat log-in.

Added: photo and video posts (20 MB max, Supabase storage), group chats. Run media_groups.sql after extras.sql. Untested live.

Next, in order:
1. Pop-ups (needs a server script; iOS 16.4+ only) and email alerts for iPhone 7
2. Video posts, likes, comments, Dom Moments (hold at a second to leave a voice note or sticker; dots on the timeline; share a moment to chat)
3. Stickers and voice notes in chat
4. Voice and video calls

Soft Dark redesign: theme.css (new), loaded by index.html. Dark is now the default. Tested with a fake database only.
Added more.sql (run once) and more.js: delete, block, unread, profile, members, back button. Untested live. posts.sql, extras.sql, media_groups.sql are not in the zip.

Added: log-in tabs, D logo, emojis, voice notes, view once text and photos, edit, 8 animated stickers. SQL order: posts, extras, media_groups, more, chat_extras, chat_photos. Video calls not built.

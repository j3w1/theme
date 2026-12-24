# Messaging

## msg.structure

**Rule:** J3ChatRow, J3MessageList, J3MessageBubble and J3Composer follow familiar messaging-app patterns in
j3w1 colours, compact. Chat rows are about 56–60 px with 40 px round avatars, a bold name, the time top-right,
a preview line in Inter and trailing muted, pinned and unread icons; the selected row is #140808 and the
unread count is light on #c81a1a. J3MessageList is the conversation: grouping, sticky day pills, system pills,
an unread divider, a typing indicator (three pulsing dots on #0d0707), jump to latest with an unread count (on
#9e1d1a), above 200 messages only the messages near the view in the page (measured heights, the list's own
scroll area), `role="log"` with polite announcements. Consecutive bubbles from one sender are 2 px apart, 8 px
between groups.

**Why:** people already know how a chat should look.

**Do / Don't:** Do group consecutive bubbles. Don't repeat the sender name on every bubble.

**Check:** `browser/messages.spec.mjs`, `browser/chat-messages.spec.mjs`.

## msg.bubble

**Rule:** Bubbles have an 18 px radius with joined sender-side corners at 6 px. Own bubbles are #1a0908 with a
1 px #6b2a28 frame; other people's are #070303 with a 1 px #482b2b frame. The body text is Inter. Time and
ticks sit at the bottom right inside the bubble, on the baseline of the last text line when they fit (a
reserved trailing space keeps text from running under them), otherwise on their own line at the bottom right;
smaller muted text; ticks centred on the time's x-height; read ticks green. This holds for every variant (in,
out, media, reply, edited, failed). Failed bubbles, own or not, show a 2 px error border inside the bubble's
size. A bubble that holds a button, field, disclosure, picture or card is square; flags and labels keep it
round.

**Why:** meta on the last line's baseline is how every messaging app reads.

**Do / Don't:** Do reserve space for the time. Don't float the time above the last line.

**Check:** `browser/chat-messages.spec.mjs`.

## msg.composer

**Rule:** One J3Composer everywhere: one pill field (20 px radius, at least 40 px tall, 4 px inner padding and
gap) holding a text area of 20 px lines (38 px minimum), with its buttons at the bottom by the last line, and
a separate 40 × 40 px send button with a 20 px icon. The field grows a line at a time up to its cap (a prop),
then scrolls. Send is quiet and disabled while the field is empty, unless voice is on, when the slot shows the
mic instead; send and mic morph in one slot with `--motion-regular`. Enter sends unless an input-method
composition is in progress or Shift is held (Shift+Enter adds a line), on every device. The app owns the draft
and keeps it per chat through `v-model`. It stays above the phone keyboard. The placeholder is muted rose.
States to test: empty with mic, typing with send, Shift+Enter newline, IME composition, phone keyboard open.

**Why:** buttons belong where the cursor and the thumb are.

**Do / Don't:** Do keep one composer. Don't build a second composer for a page.

**Check:** its component's browser test: Enter, Shift+Enter, IME composition, the mic and send states.

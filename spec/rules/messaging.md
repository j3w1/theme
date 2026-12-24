# Messaging

## msg.structure

**Rule:** J3ChatRow, J3MessageList, J3MessageBubble and J3Composer follow familiar messaging-app patterns in
j3w1 colours, compact. Chat rows are about 56–60 px with 40 px round avatars, a bold name, the time top-right,
a preview line in Inter and trailing muted, pinned and unread icons; the selected row is #140808 and the
unread count is light on #c81a1a; the Archived row is 48 px with an icon and a plain count. J3MessageList is
the conversation: grouping, sticky day pills, system pills, an unread divider, a typing indicator (three
pulsing dots on #0d0707), jump to latest with an unread count (on #9e1d1a), above 200 messages only the
messages near the view in the page (measured heights, the list's own scroll area), `role="log"` with polite
announcements. In J3MessageList, consecutive bubbles from one sender are 2 px apart, 8 px between groups.

**Why:** people already know how a chat should look.

**Do / Don't:** Do group consecutive bubbles. Don't repeat the sender name on every bubble.

**Check:** `browser/chat-messages.spec.mjs` and the browser test of J3ChatRow.

## msg.bubble

**Rule:** Bubbles have an 18 px radius. The first bubble of a group has a tail at its top sender-side corner;
the ones that follow have a 6 px corner there. Bubbles with pictures or with an `actions` slot have 8 px
corners, system pills too. Own bubbles are #1a0908 with a 1 px #6b2a28 frame; other people's are #070303 with
a 1 px #482b2b frame; drafts have a brighter frame and deleted messages none. The body text is Inter; code and
links in it stay Hack. Time and ticks sit at the bottom right inside the bubble, on the baseline of the last
text line when they fit (a reserved trailing space keeps text from running under them), otherwise on their own
line at the bottom right, in small quiet text; read ticks green. This holds for every variant (in, out, media,
reply, edited, failed). Failed bubbles, own or not, show a 2 px error border inside the bubble's size.

**Why:** meta on the last line's baseline is how every messaging app reads.

**Do / Don't:** Do reserve space for the time. Don't float the time above the last line.

**Check:** `browser/chat-messages.spec.mjs`.

## msg.composer

**Rule:** One J3Composer everywhere: one pill field (20 px radius, at least 40 px tall, 4 px side padding and
gap) holding a text area of 20 px lines (38 px minimum), with its round 32 px buttons at the bottom by the
last line, and a separate 40 × 40 px send button with a 20 px icon. The text area grows a line at a time up to
170 px, then scrolls. Send is quiet and disabled while the field is empty, unless voice is on, when the slot
shows the mic instead; send and mic morph in one slot with `--motion-regular`. Enter sends unless an
input-method composition is in progress or Shift is held (Shift+Enter adds a line), on every device. The app
owns the draft and keeps it per chat through `v-model`. On touch it sticks to the bottom of the screen while
it has focus, above the keyboard. The placeholder is muted rose.

**Why:** buttons belong where the cursor and the thumb are.

**Do / Don't:** Do keep one composer. Don't build a second composer for a page.

**Check:** the composer's unit and browser tests: Enter, Shift+Enter, IME composition, the mic and send
states.

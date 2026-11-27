# User tests: plan and kit

Five moderated sessions with the POC, run by Parsa. Five people show where people stumble and why. They don't tell us how many visitors will, so nothing from these sessions is written as a percentage or as "users want".

## 1. What we want to learn

The scope asks one question: will an LA28 visitor add a stop at a local shop on the way to their event? We split it into three:

1. **Understanding:** do visitors understand "add a stop on the way", and do it without help?
2. **Intent:** would they actually take the detour, given the extra minutes the app shows?
3. **Trust:** do they trust a shop card that says "Hours not listed", or one whose details come from public records?

Each task below maps to one of these. A task that answers none of them is cut.

## 2. Recruiting

- **Five testers.** Aim for at least one who has been to an event at SoFi Stadium or the Kia Forum, and at least one whose first language isn't English.
- **Not eligible:** anyone on the team, anyone in ENGR 170, and anyone who has seen the app.
- **Nice to have:** someone who lives along the Crenshaw corridor, and someone who doesn't usually use map apps.
- Keep a private list of names and contact details outside the repo. In this file and in the notes, testers are only T1 to T5.

| Tester | Been to SoFi or the Forum | First language | Recruited by | Session date |
| ------ | ------------------------- | -------------- | ------------ | ------------ |
| T1     |                           |                |              |              |
| T2     |                           |                |              |              |
| T3     |                           |                |              |              |
| T4     |                           |                |              |              |
| T5     |                           |                |              |              |

## 3. Consent

Read this aloud before starting, and only go ahead on a clear yes:

> "We're testing an app, not you, so there are no wrong answers. I'll take written notes without your name; I won't record audio unless you say yes. You can stop at any time. Is that okay?"

What's recorded: typed or handwritten notes, task times and ratings, labeled only T1 to T5. Audio only if the tester agrees out loud, deleted once the notes are written. No video, no photos of the tester, no names in the repo.

## 4. Setup (facilitator, before each session)

1. The phone runs the app in Expo Go with the real shop import (an empty shop list makes tasks 2 to 6 meaningless; see docs/DEMO.md).
2. Hold the My Day title for 2 seconds and tap **Reset to first launch**. Check the demo controls name the shop the walk passes, and note its interest. The alert in task 5 only fires if the tester picked that interest, so if it isn't vintage clothes, swap "vintage clothes" in task 2 for it.
3. Do Not Disturb on, brightness up, text size at the tester's own setting if they bring their phone habits up.
4. Have the observation sheet open, one copy per tester, and a timer.

Say: "Please think aloud as you go: what you're looking for, what you expect to happen. I can't help during the tasks, but I'll answer anything at the end."

## 5. Tasks

Read each task as written. Don't name or point at anything on the screen. If the tester is stuck for 2 minutes, mark "with help", give the smallest hint you can, and note it.

| #   | Task, read aloud                                                                                                                                                                                           | Answers               | Done when                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------- |
| 1   | "You have a ticket for the swimming finals at SoFi Stadium this evening. Get the app ready for your day, in whichever language you're most comfortable with."                                              | Understanding         | The tester reaches the day plan with the event picked.                              |
| 2   | "You've got a couple of hours before you need to be at the stadium, and you love vintage clothes. Plan your afternoon."                                                                                    | Understanding, Intent | A shop is part of their plan.                                                       |
| 3   | "You'd rather grab a coffee on the way too, and see the vintage place last. Change your afternoon to fit that."                                                                                            | Understanding         | Two stops, in the order they asked for.                                             |
| 4   | "A friend asks what time you have to head out from where you are now. What do you tell them?"                                                                                                              | Understanding         | They say the time the app shows.                                                    |
| 5   | Facilitator: "I'll move you along your walk for a moment." Take the phone, open the demo controls, tap **Jump to the alert**, hand it back. Then: "You're walking down the street. What would you do now?" | Intent                | They pick something and say why.                                                    |
| 6   | "Before you walk over, find out whether that place will be open when you get there, and how you'd get there."                                                                                              | Trust                 | They find the hours line (or "Hours not listed") and how to get walking directions. |

Before each session, reread the tasks against the app. If a word in a task matches a button or heading, rewrite the task.

## 6. Observation sheet (one per tester)

Tester: T__ Date: ____ Facilitator: ____ Note-taker: ____ Language used: ____

| Task | Completed (yes / with help / no) | Time | Where they hesitated | What they said (close paraphrase) | Ease 1–7 |
| ---- | -------------------------------- | ---- | -------------------- | --------------------------------- | -------- |
| 1    |                                  |      |                      |                                   |          |
| 2    |                                  |      |                      |                                   |          |
| 3    |                                  |      |                      |                                   |          |
| 4    |                                  |      |                      |                                   |          |
| 5    |                                  |      |                      |                                   |          |
| 6    |                                  |      |                      |                                   |          |

Write what happened, not what it means: "tapped the map twice, then said 'where's the list?'" rather than "map is confusing".

## 7. After the tasks

**Ease, after each task (Single Ease Question):** "Overall, how easy or difficult was that task?" 1 (very difficult) to 7 (very easy). Write it in the last column.

**Three open questions, at the end:**

1. "Would you actually make this stop on the way to your event? Why or why not?"
2. "One shop said its hours weren't listed. Would you still go? What would you want to know first?"
3. "Was there a moment you weren't sure what the app was doing? Tell me about it."

Then answer the tester's own questions and thank them.

## 8. Google Form (same questions, for the tester to fill in afterwards)

Make a free Google Form with these items, in this order. It asks for no name or email.

1. Tester code (short answer, filled in by the facilitator, T1 to T5)
2. Have you been to an event at SoFi Stadium or the Kia Forum? (Yes / No)
3. What's your first language? (short answer)
4. Which language did you use in the app? (English / Español)
5. to 10. For each task 1 to 6, as its own item: "How easy or difficult was task N?" (linear scale, 1 Very difficult to 7 Very easy), with the task's text from section 5 in the description.
6. Would you actually make this stop on the way to your event? Why or why not? (paragraph)
7. One shop said its hours weren't listed. Would you still go? What would you want to know first? (paragraph)
8. Was there a moment you weren't sure what the app was doing? (paragraph)
9. Anything else you'd like to tell us? (paragraph, optional)

## 9. After testing

Put one file per tester in `docs/user-test-notes/` (`t1.md` to `t5.md`), written from the observation sheet, with no names. Then run P9 part B, which turns the notes into a findings table, ranked fixes and GitHub issues, and adds a results section here. Part B only runs once those notes exist.

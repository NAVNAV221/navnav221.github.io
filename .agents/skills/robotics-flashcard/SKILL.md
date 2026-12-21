---
name: robotics-flashcard
description: >-
  Add or fix a concept in the robotics knowledge map (/learn/robotics/), which
  is also the flashcard deck. Use when the author learned a new robotics term
  and wants it on the map or in the quiz.
---

# Robotics flashcard

One file holds the deck: `_data/robotics.yml`. The map, the concept list and
the quiz at `/learn/robotics/practice/` are all built from it.

## A card

```yaml
- id: action-chunk          # kebab-case, unique, never renamed (quiz progress uses it)
  area: act                 # one of the ids under `areas:`
  term: Action chunk
  short: The next K actions predicted in one go. Mine: K = 30, one second of movement.
  more: Optional. Two or three sentences with a real fact from my own setup.
  links: [chunk-size, n-action-steps]
```

## Rules

- **short** is what the quiz asks about. One sentence, under 25 words, that
  someone could check. Say what it is or does, not why it matters.
- **more** only when there is something real to add: a number, an error, a
  setting, a result from my arm, notebook or logs. Otherwise leave it out.
- No fluff. Cut: "essentially", "basically", "powerful", "crucial", "key",
  "plays a role in", "it's important to note", analogies that don't add a fact.
- No em dashes. First person ("my follower arm"), since the blog is public.
- Never invent a number or a result. If it isn't in my notes, repo or a
  source I can open, ask me.
- **links**: two to five ids that already exist. Links show both ways, so
  don't add the reverse link too.
- Before adding, search the file for the term: fix the existing card instead
  of adding a duplicate.

## Check

```bash
export PATH="/opt/homebrew/opt/ruby/bin:$PATH"
bundle exec jekyll build
rg -n "—" _data/robotics.yml
```

Then open `http://localhost:4000/learn/robotics/#<id>` to see the card.
Don't commit or push unless asked.

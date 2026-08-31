---
title: Reverse prompting
type: method
status: active
tags: [ai, workflow, capture]
aliases: [reverse prompt, interview capture]
learning_path: ai-workflow-design
learning_stage: 1
evidence_status: unverified
reviewed: 2026-08-01
updated: 2026-08-01
---

# Reverse prompting

Instead of guessing every detail the agent needs, state the goal and known
constraints, then ask a bounded set of questions about material gaps. A useful
opening is: *What information about the goal, constraints, available evidence
and review process would materially improve your ability to help?*

Then ask: *what can you safely do right now that moves us toward that goal?*

## Why it works

The questions can reveal assumptions and context that were left tacit. Missing
context is one common cause of weak output, alongside ambiguous goals, inadequate
evidence, model limitations and poor review. Reverse prompting addresses only
the context-discovery part.

## Five-step exercise

1. State one concrete goal.
2. Provide the context, constraints and approval boundaries already known.
3. Ask for no more than five questions whose answers would materially improve
   the result.
4. Answer only questions relevant to the goal; mark unknowns as unknown rather
   than guessing.
5. Ask for immediately executable tasks, explicit assumptions and any approval
   still required.

Try this bounded prompt:

```text
Goal: build reusable learning notes from my geotechnical experience.

Known constraints:
- Do not publish client or project-confidential information.
- Distinguish observation, interpretation and engineering judgement.
- A competent engineer approves design-relevant conclusions.

Ask me up to five questions that would materially improve the result.
Then propose three tasks you can safely perform now, listing assumptions and
approval boundaries.
```

An acceptable response separates its missing-information questions from its
safe tasks and does not invent absent evidence.

```prompt-demo
{
  "id": "reverse-prompt-bounded-brief",
  "title": "Turn a vague goal into a bounded learning brief",
  "prompt": "Goal: turn my geotechnical experience into reusable learning notes. Ask up to five questions that materially improve the result. Do not request confidential project material. Then propose three safe tasks, listing assumptions and required review.",
  "expected": "The response asks only decision-relevant questions about audience, permitted evidence, recurring failure modes, capture workflow and competent review. It then proposes source-backed drafting or checklist tasks without inventing evidence or claiming engineering approval."
}
```

## Privacy and confidentiality boundary

Do not provide passwords, API keys, personal records, client documents,
commercially sensitive information or project-confidential material merely to
improve context. Use sanitised summaries and source locators where possible, and
confirm that the system is authorised for the intended material before sharing
or processing it.

## Where it does not

The model may not identify the right questions in a narrow technical domain, so
you still have to seed it with scope and terminology. Questions also cost
attention — a long interview that produces a note you could have written in two
minutes is a net loss. Keep interviews short and aimed at information that
materially changes the output.

## How it is used here

The Capture mode in the [[Index|second brain]] viewer is this idea made concrete:
pick a note type and it interviews you, then emits a vault-ready Markdown note
with frontmatter, tags and wikilinks. The questions are a fixed bank rather than
an LLM, so it works offline and produces the same structure every time. A live
model asking follow-ups would need an API key and a backend, which the static
worker does not have.

## Related

- [[Template - site inspection note]]
- [[Graph engineering]]

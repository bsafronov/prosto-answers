# Answer Platform

This context describes the independent question-and-answer content published by Prosto.Answers and the people or agents that create and read it.

## Language

**Question**:
A concrete practical problem expressed as a title and narrow enough to be resolved by one Answer. A Question that asks for separate outcomes must be split.
_Avoid_: Topic, subject, prompt

**Answer Identity**:
The stable combination of a Question's meaning and its Reader Outcome. Different wording does not create a new identity; a matching Answer is revised instead of duplicated.
_Avoid_: Exact title, search phrase, duplicate Answer

**Reader Outcome**:
The one practical action or change in understanding that an Answer enables for its Reader.
_Avoid_: Learning Outcome, topic coverage

**Answer**:
An independently useful published explanation that resolves one Question and owns one Reader Outcome. The whole Answer follows the Minimum Complete Answer rule instead of repeating itself through a separate summary.
_Avoid_: Post, article, lesson

**Minimum Complete Answer**:
The shortest complete explanation that preserves factual accuracy, necessary context, limitations, and actionability for its Reader Outcome. It removes filler, repetition, and unnecessary structure but never removes qualifications needed for correctness.
_Avoid_: Short answer, summary block, oversimplification

**Explanatory Visual**:
A table or diagram included because it makes a specific relationship or structure easier to understand, with an equivalent textual explanation for the Reader.
_Avoid_: Decoration, visual quota, unexplained image

**Reader**:
A Russian-speaking adult with no assumed subject expertise who arrives with one concrete Question and limited time. An Answer for specialists declares any required prior knowledge.
_Avoid_: Student, learner, user

**Answer Voice**:
The clear, respectful, conversational Russian voice that addresses the Reader as `ты`, explains precise ideas in plain language, and removes bureaucratic or decorative filler.
_Avoid_: Formal `вы`, bureaucratic prose, infantilization

**Answer Language**:
Natural Russian composed directly for Russian-speaking Readers. It is the platform's only supported content and interface language.
_Avoid_: Translation-shaped Russian, multilingual variant

**Answer Catalog**:
The searchable public collection of independent Answers across any subject and the primary place for Readers to discover Questions. It has no tag or category hierarchy.
_Avoid_: Course Catalog, curriculum, publication feed

**Answer Creation Time**:
The Reader-visible time when an Answer first becomes public. Later revisions do not change it.
_Avoid_: Modification time, verification date, content freshness

**Answer Page**:
The public page for one Answer, headed by its Question and containing its creation and latest revision times, Answer content, Related Answers, and any required Source Links. A time-sensitive Answer also shows its verification date.
_Avoid_: Lesson page, post page, topic page

**Answer Revision Time**:
The Reader-visible time of the latest published change to an Answer. Readers see no version history or change log.
_Avoid_: Answer Creation Time, Content Freshness, Git history

**Reading Experience**:
Public, read-only access to the Answer Catalog without accounts, progress, notes, bookmarks, community features, Reader feedback, analytics, offline availability, or document exports. Theme Preference is its only personal state.
_Avoid_: Learning platform, community, personal workspace

**Theme Preference**:
The Reader's light or dark presentation choice, which follows the system preference by default and remembers a manual override.
_Avoid_: Account setting, progress state, theme profile

**Related Answer**:
A deliberate link from one Answer to another that helps the Reader prepare, continue, or explore. It provides guidance but creates no required order, progression, or completion state.
_Avoid_: Prerequisite gate, learning path, shared tag

**Factual Risk**:
The `standard` or `high` classification of harm caused by an incorrect or outdated Answer. High Factual Risk does not ban a subject, but requires source links and stronger review.
_Avoid_: Subject ban, harmlessness claim, expert approval

**Source Link**:
A visible link that supports high-risk information in an Answer.
_Avoid_: Bibliography quota, audit evidence, decorative reference

**Content Freshness**:
The verified currency of an Answer's source-dependent information, separate from its creation or modification date. Each Answer is stable or time-sensitive, and a time-sensitive Answer has a review deadline.
_Avoid_: Recent edit, publication date, permanent correctness

**Answer Owner**:
The person who asks the platform to inspect a subject and approves the proposed Questions before Answers are written.
_Avoid_: Reader, author, subject-matter expert

**Answer Request**:
A short request from the Answer Owner that identifies a subject to inspect but does not prescribe how many Questions or Answers it requires.
_Avoid_: Topic, final Question, prompt

**Answer Plan**:
The compact, non-public proposal approved before authoring: one or more Questions, one Reader Outcome per Question, reasons for splitting, links between future Answers, and Factual Risk. It remains available for audit and revision.
_Avoid_: Answer draft, table of contents, tag list

**Answer Set**:
The one or more Answers produced from a single approved Answer Plan and published together only when every Answer passes its quality checks. After publication, each Answer remains independently useful and revisable.
_Avoid_: Course, learning path, partial publication

**Answer Authoring Skill**:
The design-time workflow that inspects an Answer Request, detects an existing Answer Identity, proposes an Answer Plan for creation or revision, waits for Answer Owner approval, and then produces an Answer Set through publication.
_Avoid_: Chatbot, runtime generator, one-shot prompt

**Authoring Agent**:
An AI agent that executes the Answer Authoring Skill to create or revise Answers before publication and never generates an Answer in response to a Reader at runtime.
_Avoid_: Chatbot, runtime assistant

**Delegated Answer Authoring**:
The collaboration mode in which the Answer Owner approves the Answer Plan and the Authoring Agent owns all later writing, audit, correction, validation, and publication. Failed quality gates block publication; no later approval is required.
_Avoid_: Unsupervised generation, repeated approval gates

**Independent Answer Audit**:
A fresh-context AI review that checks completed Answers against their approved Answer Plan, evidence, usefulness, Russian, safety, and accessibility before publication.
_Avoid_: Authoring Agent self-review, expert approval, final proof

**Answer Audit Record**:
A compact, non-reader-facing record of the Independent Answer Audit for one Answer, including its findings and corrections.
_Avoid_: Batch report, quality claim, Reader content

**Publication Check**:
The minimal evidence required before an Answer becomes public: a successful Independent Answer Audit and verification that its content and presentation are valid.
_Avoid_: Repeated owner approval, complex publication workflow

**Answer Removal**:
An Answer Owner-authorized action that removes an Answer only after the Authoring Agent reports every affected Related Answer.
_Avoid_: Automatic deletion, stale-content cleanup
